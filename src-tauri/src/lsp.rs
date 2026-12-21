//! Bridges the editor to language servers over stdin and stdout.
//! To add a language, add an entry to `server`.

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::{fs, sync::Mutex, thread};
use tauri::{AppHandle, Emitter, State};

struct Server {
    command: &'static str,
    /// Files the server needs before it starts. Existing ones are kept.
    files: &'static [(&'static str, &'static str)],
}

fn server(language: &str) -> Option<Server> {
    match language {
        "rust" => Some(Server {
            command: "rust-analyzer",
            files: &[
                ("Cargo.toml", "[package]\nname = \"scratch\"\nversion = \"0.1.0\"\nedition = \"2021\"\n\n[[bin]]\nname = \"scratch\"\npath = \"main.rs\"\n\n[workspace]\n"),
                ("main.rs", "fn main() {}\n"),
            ],
        }),
        _ => None,
    }
}

#[derive(Default)]
pub struct Servers(Mutex<HashMap<String, (Child, ChildStdin)>>);

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn read_message(reader: &mut impl BufRead) -> Option<String> {
    let mut length = 0;
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).ok()? == 0 {
            return None;
        }
        if line.trim().is_empty() {
            break;
        }
        if let Some(value) = line.strip_prefix("Content-Length:") {
            length = value.trim().parse().ok()?;
        }
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).ok()?;
    String::from_utf8(body).ok()
}

/// Starts the language's server and returns the project folder.
#[tauri::command]
pub fn lsp_start(app: AppHandle, servers: State<Servers>, language: String) -> Result<String, String> {
    let config = server(&language).ok_or("no language server configured")?;
    let installed = Command::new(config.command).arg("--version").output();
    if !installed.is_ok_and(|o| o.status.success()) {
        return Err(format!("{} is not installed", config.command));
    }

    let dir = crate::run_dir();
    fs::create_dir_all(&dir).map_err(err)?;
    for (name, content) in config.files {
        if !dir.join(name).exists() {
            fs::write(dir.join(name), content).map_err(err)?;
        }
    }
    // macOS temp folders are symlinks, and servers report the real path.
    let dir = dir.canonicalize().map_err(err)?;

    let mut child = Command::new(config.command)
        .current_dir(&dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(err)?;
    let stdin = child.stdin.take().ok_or("no stdin")?;
    let mut reader = BufReader::new(child.stdout.take().ok_or("no stdout")?);
    let id = language.clone();
    thread::spawn(move || {
        while let Some(message) = read_message(&mut reader) {
            if app.emit("lsp-message", (&id, message)).is_err() {
                break;
            }
        }
    });

    if let Some((mut old, _)) = servers.0.lock().map_err(err)?.insert(language, (child, stdin)) {
        let _ = old.kill();
    }
    Ok(dir.display().to_string())
}

#[tauri::command]
pub fn lsp_send(servers: State<Servers>, language: String, message: String) -> Result<(), String> {
    let mut servers = servers.0.lock().map_err(err)?;
    let (_, stdin) = servers.get_mut(&language).ok_or("server is not running")?;
    write!(stdin, "Content-Length: {}\r\n\r\n{message}", message.len()).map_err(err)?;
    stdin.flush().map_err(err)
}
