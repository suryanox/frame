#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod lsp;
mod packages;

use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use std::io::{Read, Write};
use std::{fs, path::PathBuf, sync::Mutex, thread};
use tauri::{AppHandle, Emitter, State};

struct Pty {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

/// The interactive shell, and the program started by Run.
#[derive(Default)]
struct Sessions {
    shell: Mutex<Option<Pty>>,
    run: Mutex<Option<Pty>>,
}

fn run_dir() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_default()).join(".frame/project")
}

fn size(cols: u16, rows: u16) -> PtySize {
    PtySize { cols, rows, pixel_width: 0, pixel_height: 0 }
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

/// Starts a command in a new PTY and sends its output as `event`.
fn start(app: AppHandle, mut cmd: CommandBuilder, event: &'static str, size: PtySize) -> Result<Pty, String> {
    cmd.cwd(run_dir());
    cmd.env("TERM", "xterm-256color");
    let pair = native_pty_system().openpty(size).map_err(err)?;
    let child = pair.slave.spawn_command(cmd).map_err(err)?;
    let mut reader = pair.master.try_clone_reader().map_err(err)?;
    let writer = pair.master.take_writer().map_err(err)?;
    thread::spawn(move || {
        let mut buf = [0u8; 4096];
        while let Ok(n) = reader.read(&mut buf) {
            if n == 0 || app.emit(event, buf[..n].to_vec()).is_err() {
                break;
            }
        }
    });
    Ok(Pty { master: pair.master, writer, child })
}

fn replace(slot: &Mutex<Option<Pty>>, pty: Pty) -> Result<(), String> {
    if let Some(mut old) = slot.lock().map_err(err)?.replace(pty) {
        let _ = old.child.kill();
    }
    Ok(())
}

fn send(slot: &Mutex<Option<Pty>>, data: &str) -> Result<(), String> {
    match slot.lock().map_err(err)?.as_mut() {
        Some(pty) => pty.writer.write_all(data.as_bytes()).map_err(err),
        None => Ok(()),
    }
}

#[tauri::command]
fn pty_spawn(app: AppHandle, sessions: State<Sessions>, cols: u16, rows: u16) -> Result<(), String> {
    fs::create_dir_all(run_dir()).map_err(err)?;
    let mut cmd = CommandBuilder::new(std::env::var("SHELL").unwrap_or("/bin/zsh".into()));
    cmd.arg("-l");
    replace(&sessions.shell, start(app, cmd, "pty-data", size(cols, rows))?)
}

#[tauri::command]
fn pty_write(sessions: State<Sessions>, data: String) -> Result<(), String> {
    send(&sessions.shell, &data)
}

#[tauri::command]
fn pty_resize(sessions: State<Sessions>, cols: u16, rows: u16) -> Result<(), String> {
    match sessions.shell.lock().map_err(err)?.as_ref() {
        Some(pty) => pty.master.resize(size(cols, rows)).map_err(err),
        None => Ok(()),
    }
}

/// Compiles the code. Returns whether it passed, and rustc's JSON lines.
#[tauri::command]
async fn check_code(code: String) -> Result<(bool, String), String> {
    let dir = packages::ensure_project()?;
    fs::write(dir.join("main.rs"), code).map_err(err)?;
    let build = std::process::Command::new("cargo")
        .args(["build", "--message-format=json-diagnostic-rendered-ansi", "--target-dir", "target"])
        .current_dir(&dir)
        .output()
        .map_err(err)?;
    let mut output = String::from_utf8_lossy(&build.stdout).into_owned();
    if !build.status.success() {
        // Problems with Cargo itself are reported as plain text.
        output.push_str(&String::from_utf8_lossy(&build.stderr));
    }
    Ok((build.status.success(), output))
}

/// Runs the compiled program directly, so no command is typed or echoed.
#[tauri::command]
fn run_code(app: AppHandle, sessions: State<Sessions>, cols: u16, rows: u16) -> Result<(), String> {
    let cmd = CommandBuilder::new(run_dir().join("target/debug/scratch"));
    replace(&sessions.run, start(app, cmd, "run-data", size(cols, rows))?)
}

#[tauri::command]
fn run_write(sessions: State<Sessions>, data: String) -> Result<(), String> {
    send(&sessions.run, &data)
}

fn main() {
    tauri::Builder::default()
        .manage(Sessions::default())
        .manage(lsp::Servers::default())
        .invoke_handler(tauri::generate_handler![
            pty_spawn, pty_write, pty_resize, check_code, run_code, run_write,
            lsp::lsp_start, lsp::lsp_send,
            packages::list_packages, packages::add_package, packages::remove_package
        ])
        .run(tauri::generate_context!())
        .expect("failed to start frame");
}
