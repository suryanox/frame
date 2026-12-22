use crate::{error::Result, project};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};
use std::{path::PathBuf, sync::Mutex, thread};
use tauri::{AppHandle, Emitter, State};

const MESSAGE_EVENT: &str = "lsp-message";

struct Server {
    command: &'static str,
    prepare: fn() -> Result<PathBuf>,
}

fn server(language: &str) -> Option<Server> {
    match language {
        "rust" => Some(Server {
            command: "rust-analyzer",
            prepare: project::ensure,
        }),
        _ => None,
    }
}

#[derive(Default)]
pub struct Servers(Mutex<HashMap<String, (Child, ChildStdin)>>);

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

fn forward_messages(app: AppHandle, language: String, stdout: ChildStdout) {
    thread::spawn(move || {
        let mut reader = BufReader::new(stdout);
        while let Some(message) = read_message(&mut reader) {
            if app.emit(MESSAGE_EVENT, (&language, message)).is_err() {
                break;
            }
        }
    });
}

fn is_installed(command: &str) -> bool {
    Command::new(command)
        .arg("--version")
        .output()
        .is_ok_and(|output| output.status.success())
}

#[tauri::command]
pub fn lsp_start(app: AppHandle, servers: State<Servers>, language: String) -> Result<String> {
    let config = server(&language).ok_or("no language server configured")?;
    if !is_installed(config.command) {
        return Err(format!("{} is not installed", config.command).into());
    }

    let dir = (config.prepare)()?.canonicalize()?;
    let mut child = Command::new(config.command)
        .current_dir(&dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    let stdin = child.stdin.take().ok_or("no stdin")?;
    let stdout = child.stdout.take().ok_or("no stdout")?;
    forward_messages(app, language.clone(), stdout);

    if let Some((mut old, _)) = servers.0.lock()?.insert(language, (child, stdin)) {
        let _ = old.kill();
    }
    Ok(dir.display().to_string())
}

#[tauri::command]
pub fn lsp_send(servers: State<Servers>, language: String, message: String) -> Result<()> {
    let mut servers = servers.0.lock()?;
    let (_, stdin) = servers
        .get_mut(&language)
        .ok_or("server is not running")?;
    write!(stdin, "Content-Length: {}\r\n\r\n{message}", message.len())?;
    stdin.flush()?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn reads_each_message_by_its_length() {
        let input = "Content-Length: 2\r\n\r\n{}Content-Length: 4\r\n\r\nnull";
        let mut reader = Cursor::new(input.as_bytes());

        assert_eq!(read_message(&mut reader).as_deref(), Some("{}"));
        assert_eq!(read_message(&mut reader).as_deref(), Some("null"));
        assert_eq!(read_message(&mut reader), None);
    }

    #[test]
    fn ignores_other_headers() {
        let input = "Content-Type: x\r\nContent-Length: 2\r\n\r\n{}";
        let mut reader = Cursor::new(input.as_bytes());

        assert_eq!(read_message(&mut reader).as_deref(), Some("{}"));
    }

    #[test]
    fn only_rust_has_a_server() {
        assert!(server("rust").is_some());
        assert!(server("cobol").is_none());
    }
}
