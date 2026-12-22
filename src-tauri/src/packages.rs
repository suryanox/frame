use crate::{error::Result, project};
use std::process::{Command, Output};

fn cargo(args: &[&str]) -> Result<Output> {
    let output = Command::new("cargo")
        .args(args)
        .current_dir(project::ensure()?)
        .output()?;

    if output.status.success() {
        Ok(output)
    } else {
        Err(String::from_utf8_lossy(&output.stderr).into_owned().into())
    }
}

fn validate_name(name: &str) -> Result<()> {
    let starts_well = name.starts_with(|c: char| c.is_ascii_alphanumeric());
    let only_valid = name
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_'));

    if starts_well && only_valid {
        Ok(())
    } else {
        Err("that is not a package name".into())
    }
}

#[tauri::command]
pub async fn list_packages() -> Result<String> {
    let metadata = cargo(&["metadata", "--format-version", "1"])?;
    Ok(String::from_utf8_lossy(&metadata.stdout).into_owned())
}

#[tauri::command]
pub async fn add_package(name: String, version: String, features: String) -> Result<()> {
    validate_name(&name)?;

    let spec = if version.is_empty() {
        name
    } else {
        format!("{name}@{version}")
    };
    let features_flag = format!("--features={features}");
    let mut args = vec!["add", spec.as_str()];
    if !features.is_empty() {
        args.push(&features_flag);
    }
    cargo(&args)?;

    let _ = cargo(&["build", "--target-dir", "target"]);
    Ok(())
}

#[tauri::command]
pub async fn remove_package(name: String) -> Result<()> {
    validate_name(&name)?;
    cargo(&["remove", &name])?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::validate_name;

    #[test]
    fn accepts_ordinary_package_names() {
        for name in ["tokio", "serde_json", "tracing-subscriber", "base64"] {
            assert!(validate_name(name).is_ok(), "{name}");
        }
    }

    #[test]
    fn rejects_anything_cargo_could_read_as_an_option() {
        for name in ["", "--path", "-x", "a b", "tokio;rm", "../evil"] {
            assert!(validate_name(name).is_err(), "{name}");
        }
    }
}
