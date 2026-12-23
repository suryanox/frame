#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod animation;
mod browser;
mod compile;
mod error;
mod lsp;
mod packages;
mod project;
mod pty;

fn main() {
    tauri::Builder::default()
        .manage(pty::Sessions::default())
        .manage(lsp::Servers::default())
        .invoke_handler(tauri::generate_handler![
            pty::pty_spawn,
            pty::pty_write,
            pty::pty_resize,
            compile::check_code,
            compile::run_code,
            compile::run_write,
            lsp::lsp_start,
            lsp::lsp_send,
            packages::list_packages,
            packages::add_package,
            packages::remove_package,
            animation::render_animation,
            browser::browser_open,
            browser::browser_place,
            browser::browser_action,
            browser::browser_close,
        ])
        .run(tauri::generate_context!())
        .expect("failed to start frame");
}
