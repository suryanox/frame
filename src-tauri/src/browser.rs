use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, Url, WebviewBuilder, WebviewUrl};

const LABEL: &str = "browser";

#[tauri::command]
pub async fn browser_open(
    app: AppHandle,
    url: String,
    position: LogicalPosition<f64>,
    size: LogicalSize<f64>,
    script: String,
) -> Result<(), String> {
    let url = Url::parse(&url).map_err(|e| e.to_string())?;
    if !matches!(url.scheme(), "http" | "https") {
        return Err("Only http and https links can be opened".into());
    }

    if let Some(webview) = app.get_webview(LABEL) {
        return webview.navigate(url).map_err(|e| e.to_string());
    }

    let window = app.get_window("main").ok_or("Main window not found")?;
    let builder =
        WebviewBuilder::new(LABEL, WebviewUrl::External(url)).initialization_script(&script);
    window
        .add_child(builder, position, size)
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn browser_place(
    app: AppHandle,
    position: LogicalPosition<f64>,
    size: LogicalSize<f64>,
) -> Result<(), String> {
    let Some(webview) = app.get_webview(LABEL) else {
        return Ok(());
    };
    webview.set_position(position).map_err(|e| e.to_string())?;
    webview.set_size(size).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn browser_action(app: AppHandle, action: String) -> Result<(), String> {
    let script = match action.as_str() {
        "back" => "history.back()",
        "reload" => "location.reload()",
        "pen" => "window.__framePen?.()",
        _ => return Err(format!("Unknown browser action: {action}")),
    };
    let Some(webview) = app.get_webview(LABEL) else {
        return Ok(());
    };
    webview.set_focus().map_err(|e| e.to_string())?;
    webview.eval(script).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn browser_show(app: AppHandle, visible: bool) -> Result<(), String> {
    let Some(webview) = app.get_webview(LABEL) else {
        return Ok(());
    };
    if visible {
        return webview.show().map_err(|e| e.to_string());
    }
    webview
        .eval("document.querySelectorAll('video, audio').forEach((media) => media.pause())")
        .map_err(|e| e.to_string())?;
    webview.hide().map_err(|e| e.to_string())
}
