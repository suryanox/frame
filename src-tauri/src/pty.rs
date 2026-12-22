use crate::{error::Result, project};
use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use std::io::{Read, Write};
use std::{sync::Mutex, thread};
use tauri::{AppHandle, Emitter, State};

pub const SHELL_EVENT: &str = "pty-data";
pub const RUN_EVENT: &str = "run-data";

const READ_BUFFER: usize = 4096;
const DEFAULT_SHELL: &str = "/bin/zsh";

pub struct Pty {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

fn size(cols: u16, rows: u16) -> PtySize {
    PtySize {
        cols,
        rows,
        pixel_width: 0,
        pixel_height: 0,
    }
}

impl Pty {
    pub fn start(
        app: AppHandle,
        mut command: CommandBuilder,
        event: &'static str,
        cols: u16,
        rows: u16,
    ) -> Result<Self> {
        command.cwd(project::dir());
        command.env("TERM", "xterm-256color");

        let pair = native_pty_system().openpty(size(cols, rows))?;
        let child = pair.slave.spawn_command(command)?;
        let reader = pair.master.try_clone_reader()?;
        let writer = pair.master.take_writer()?;
        forward_output(app, reader, event);

        Ok(Self {
            master: pair.master,
            writer,
            child,
        })
    }
}

fn forward_output(app: AppHandle, mut reader: Box<dyn Read + Send>, event: &'static str) {
    thread::spawn(move || {
        let mut buffer = [0u8; READ_BUFFER];
        while let Ok(read) = reader.read(&mut buffer) {
            if read == 0 || app.emit(event, buffer[..read].to_vec()).is_err() {
                break;
            }
        }
    });
}

#[derive(Default)]
pub struct Slot(Mutex<Option<Pty>>);

impl Slot {
    pub fn replace(&self, pty: Pty) -> Result<()> {
        if let Some(mut old) = self.0.lock()?.replace(pty) {
            let _ = old.child.kill();
        }
        Ok(())
    }

    pub fn write(&self, data: &str) -> Result<()> {
        if let Some(pty) = self.0.lock()?.as_mut() {
            pty.writer.write_all(data.as_bytes())?;
        }
        Ok(())
    }

    pub fn resize(&self, cols: u16, rows: u16) -> Result<()> {
        if let Some(pty) = self.0.lock()?.as_ref() {
            pty.master.resize(size(cols, rows))?;
        }
        Ok(())
    }
}

#[derive(Default)]
pub struct Sessions {
    pub shell: Slot,
    pub run: Slot,
}

#[tauri::command]
pub fn pty_spawn(app: AppHandle, sessions: State<Sessions>, cols: u16, rows: u16) -> Result<()> {
    project::ensure()?;
    let shell = std::env::var("SHELL").unwrap_or_else(|_| DEFAULT_SHELL.into());
    let mut command = CommandBuilder::new(shell);
    command.arg("-l");
    sessions
        .shell
        .replace(Pty::start(app, command, SHELL_EVENT, cols, rows)?)
}

#[tauri::command]
pub fn pty_write(sessions: State<Sessions>, data: String) -> Result<()> {
    sessions.shell.write(&data)
}

#[tauri::command]
pub fn pty_resize(sessions: State<Sessions>, cols: u16, rows: u16) -> Result<()> {
    sessions.shell.resize(cols, rows)
}
