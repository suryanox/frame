//! The Cargo project behind the editor, and the packages in it.

use std::{fs, path::PathBuf, process::Command, process::Output};

pub const MANIFEST: &str = "[package]\nname = \"scratch\"\nversion = \"0.1.0\"\nedition = \"2021\"\n\n[[bin]]\nname = \"scratch\"\npath = \"main.rs\"\n\n[workspace]\n";

pub fn ensure_project() -> Result<PathBuf, String> {
    let dir = crate::run_dir();
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    for (name, content) in [("Cargo.toml", MANIFEST), ("main.rs", "fn main() {}\n")] {
        if !dir.join(name).exists() {
            fs::write(dir.join(name), content).map_err(|e| e.to_string())?;
        }
    }
    Ok(dir)
}

fn cargo(args: &[&str]) -> Result<Output, String> {
    let output = Command::new("cargo")
        .args(args)
        .current_dir(ensure_project()?)
        .output()
        .map_err(|e| e.to_string())?;
    if output.status.success() {
        Ok(output)
    } else {
        Err(String::from_utf8_lossy(&output.stderr).into_owned())
    }
}

/// Stops input such as `--path` from being read as a Cargo option.
fn valid(name: &str) -> Result<(), String> {
    let start = name.starts_with(|c: char| c.is_ascii_alphanumeric());
    let rest = name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    if start && rest {
        Ok(())
    } else {
        Err("that is not a package name".into())
    }
}

/// Cargo's description of the project, including every package's features.
#[tauri::command]
pub async fn list_packages() -> Result<String, String> {
    let metadata = cargo(&["metadata", "--format-version", "1"])?;
    Ok(String::from_utf8_lossy(&metadata.stdout).into_owned())
}

#[tauri::command]
pub async fn add_package(name: String, version: String, features: String) -> Result<(), String> {
    valid(&name)?;
    let spec = if version.is_empty() { name } else { format!("{name}@{version}") };
    let flag = format!("--features={features}");
    let mut args = vec!["add", spec.as_str()];
    if !features.is_empty() {
        args.push(&flag);
    }
    cargo(&args)?;
    // Compile it now so the next Run is quick. Errors in your code don't matter here.
    let _ = cargo(&["build", "--target-dir", "target"]);
    Ok(())
}

#[tauri::command]
pub async fn remove_package(name: String) -> Result<(), String> {
    valid(&name)?;
    cargo(&["remove", &name]).map(|_| ())
}
