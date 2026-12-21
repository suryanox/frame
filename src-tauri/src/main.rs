#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use std::io::{Read, Write};
use std::{fs, path::PathBuf, sync::Mutex, thread, time::Duration};
use tauri::{AppHandle, Emitter, State};

struct Pty {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

#[derive(Default)]
struct Shell(Mutex<Option<Pty>>);

fn run_dir() -> PathBuf {
    std::env::temp_dir().join("frame-run")
}

fn size(cols: u16, rows: u16) -> PtySize {
    PtySize { cols, rows, pixel_width: 0, pixel_height: 0 }
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[tauri::command]
fn pty_spawn(app: AppHandle, shell: State<Shell>, cols: u16, rows: u16) -> Result<(), String> {
    fs::create_dir_all(run_dir()).map_err(err)?;
    let pair = native_pty_system().openpty(size(cols, rows)).map_err(err)?;

    let mut cmd = CommandBuilder::new(std::env::var("SHELL").unwrap_or("/bin/zsh".into()));
    cmd.arg("-l");
    cmd.cwd(run_dir());
    cmd.env("TERM", "xterm-256color");
    let child = pair.slave.spawn_command(cmd).map_err(err)?;

    let mut reader = pair.master.try_clone_reader().map_err(err)?;
    let writer = pair.master.take_writer().map_err(err)?;
    thread::spawn(move || {
        let mut buf = [0u8; 4096];
        while let Ok(n) = reader.read(&mut buf) {
            if n == 0 || app.emit("pty-data", buf[..n].to_vec()).is_err() {
                break;
            }
        }
    });

    let pty = Pty { master: pair.master, writer, child };
    if let Some(mut old) = shell.0.lock().map_err(err)?.replace(pty) {
        let _ = old.child.kill();
    }
    Ok(())
}

fn send(shell: &Shell, data: &str) -> Result<(), String> {
    let mut guard = shell.0.lock().map_err(err)?;
    let pty = guard.as_mut().ok_or("terminal is not running")?;
    pty.writer.write_all(data.as_bytes()).map_err(err)
}

#[tauri::command]
fn pty_write(shell: State<Shell>, data: String) -> Result<(), String> {
    send(&shell, &data)
}

#[tauri::command]
fn pty_resize(shell: State<Shell>, cols: u16, rows: u16) -> Result<(), String> {
    let guard = shell.0.lock().map_err(err)?;
    let pty = guard.as_ref().ok_or("terminal is not running")?;
    pty.master.resize(size(cols, rows)).map_err(err)
}

/// Saves and checks the code. Returns whether it passed, and rustc's JSON lines.
#[tauri::command]
async fn check_code(code: String) -> Result<(bool, String), String> {
    let dir = run_dir();
    fs::create_dir_all(&dir).map_err(err)?;
    fs::write(dir.join("main.rs"), code).map_err(err)?;

    // Type-check and borrow-check only, to get errors with their positions.
    let check = std::process::Command::new("rustc")
        .args(["--edition", "2021", "--error-format=json", "--emit=metadata", "-o"])
        .arg(dir.join("check.rmeta"))
        .arg(dir.join("main.rs"))
        .output()
        .map_err(err)?;

    Ok((check.status.success(), String::from_utf8_lossy(&check.stderr).into_owned()))
}

/// Compiles and runs the last checked code in the terminal.
#[tauri::command]
async fn run_code(shell: State<'_, Shell>) -> Result<(), String> {
    // Stop whatever is running before typing the next command.
    send(&shell, "\x03")?;
    thread::sleep(Duration::from_millis(100));
    let dir = run_dir();
    let d = dir.display();
    send(
        &shell,
        &format!("clear && rustc --edition 2021 -A warnings '{d}/main.rs' -o '{d}/main' && '{d}/main'\n"),
    )
}

fn main() {
    tauri::Builder::default()
        .manage(Shell::default())
        .invoke_handler(tauri::generate_handler![pty_spawn, pty_write, pty_resize, check_code, run_code])
        .run(tauri::generate_context!())
        .expect("failed to start frame");
}
