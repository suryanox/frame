//! Renders a Manim script and returns the video.

use std::path::{Path, PathBuf};
use std::{fs, process::Command, time::Duration, time::SystemTime};

/// The newest finished video written since `since`.
fn newest(dir: &Path, since: SystemTime) -> Option<(SystemTime, PathBuf)> {
    fs::read_dir(dir)
        .ok()?
        .flatten()
        .filter_map(|entry| {
            let path = entry.path();
            if path.is_dir() {
                // Partial files are pieces of the final video.
                return (entry.file_name() != "partial_movie_files").then(|| newest(&path, since))?;
            }
            let time = entry.metadata().ok()?.modified().ok()?;
            (path.extension()? == "mp4" && time >= since).then_some((time, path))
        })
        .max()
}

#[tauri::command]
pub async fn render_animation(script: String) -> Result<tauri::ipc::Response, String> {
    let dir = crate::run_dir().join("animation");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    fs::write(dir.join("scene.py"), script).map_err(|e| e.to_string())?;

    // File times can be slightly coarser than the clock.
    let start = SystemTime::now() - Duration::from_secs(1);
    let output = Command::new("manim")
        .args(["render", "-qm", "-a", "--media_dir", "media", "scene.py"])
        .current_dir(&dir)
        .output()
        .map_err(|e| format!("Could not start manim: {e}. Is it installed?"))?;
    if !output.status.success() {
        return Err(format!(
            "{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        ));
    }

    let (_, video) = newest(&dir.join("media/videos"), start)
        .ok_or("No video was made. The scene needs at least one self.play or self.wait.")?;
    let bytes = fs::read(video).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}
