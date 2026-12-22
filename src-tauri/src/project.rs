use crate::error::Result;
use std::{fs, path::PathBuf};

pub const ENTRY_FILE: &str = "main.rs";
const BINARY_NAME: &str = "scratch";
const EMPTY_PROGRAM: &str = "fn main() {}\n";

const MANIFEST: &str = "[package]
name = \"scratch\"
version = \"0.1.0\"
edition = \"2021\"

[[bin]]
name = \"scratch\"
path = \"main.rs\"

[workspace]
";

pub fn dir() -> PathBuf {
    PathBuf::from(std::env::var("HOME").unwrap_or_default()).join(".frame/project")
}

pub fn binary() -> PathBuf {
    dir().join("target/debug").join(BINARY_NAME)
}

pub fn ensure() -> Result<PathBuf> {
    let dir = dir();
    fs::create_dir_all(&dir)?;

    for (name, content) in [("Cargo.toml", MANIFEST), (ENTRY_FILE, EMPTY_PROGRAM)] {
        let path = dir.join(name);
        if !path.exists() {
            fs::write(path, content)?;
        }
    }
    Ok(dir)
}
