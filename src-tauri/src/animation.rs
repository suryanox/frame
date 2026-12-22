use crate::{error::Result, project};
use std::path::{Path, PathBuf};
use std::{fs, process::Command, time::Duration, time::SystemTime};

const SCENE_FILE: &str = "scene.py";
const PARTIAL_FILES: &str = "partial_movie_files";
const CLOCK_SLACK: Duration = Duration::from_secs(1);

fn newest_video(dir: &Path, since: SystemTime) -> Option<(SystemTime, PathBuf)> {
    fs::read_dir(dir)
        .ok()?
        .flatten()
        .filter_map(|entry| {
            let path = entry.path();
            if path.is_dir() {
                return (entry.file_name() != PARTIAL_FILES)
                    .then(|| newest_video(&path, since))?;
            }
            let modified = entry.metadata().ok()?.modified().ok()?;
            (path.extension()? == "mp4" && modified >= since).then_some((modified, path))
        })
        .max()
}

#[tauri::command]
pub async fn render_animation(script: String) -> Result<tauri::ipc::Response> {
    let dir = project::dir().join("animation");
    fs::create_dir_all(&dir)?;
    fs::write(dir.join(SCENE_FILE), script)?;

    let started = SystemTime::now() - CLOCK_SLACK;
    let output = Command::new("manim")
        .args(["render", "-qm", "-a", "--media_dir", "media", SCENE_FILE])
        .current_dir(&dir)
        .output()
        .map_err(|e| format!("Could not start manim: {e}. Is it installed?"))?;

    if !output.status.success() {
        let stdout = String::from_utf8_lossy(&output.stdout);
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("{stdout}{stderr}").into());
    }

    let (_, video) = newest_video(&dir.join("media/videos"), started)
        .ok_or("No video was made. The scene needs at least one self.play or self.wait.")?;
    Ok(tauri::ipc::Response::new(fs::read(video)?))
}
