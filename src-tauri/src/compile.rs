use crate::{
    error::Result,
    project,
    pty::{Pty, Sessions, RUN_EVENT},
};
use portable_pty::CommandBuilder;
use std::{fs, process::Command};
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn check_code(code: String) -> Result<(bool, String)> {
    let dir = project::ensure()?;
    fs::write(dir.join(project::ENTRY_FILE), code)?;

    let build = Command::new("cargo")
        .args([
            "build",
            "--message-format=json-diagnostic-rendered-ansi",
            "--target-dir",
            "target",
        ])
        .current_dir(&dir)
        .output()?;

    let success = build.status.success();
    let mut output = String::from_utf8_lossy(&build.stdout).into_owned();
    if !success {
        output.push_str(&String::from_utf8_lossy(&build.stderr));
    }
    Ok((success, output))
}

#[tauri::command]
pub fn run_code(app: AppHandle, sessions: State<Sessions>, cols: u16, rows: u16) -> Result<()> {
    let command = CommandBuilder::new(project::binary());
    sessions
        .run
        .replace(Pty::start(app, command, RUN_EVENT, cols, rows)?)
}

#[tauri::command]
pub fn run_write(sessions: State<Sessions>, data: String) -> Result<()> {
    sessions.run.write(&data)
}
