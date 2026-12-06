// The shell: one window showing the built page, and the platform bridge's commands. The mobile targets enter
// here directly; the desktop ones through main.rs.
//
// When STANCE_UI_E2E holds a script (the stance's `platforms` check sets it), the shell evaluates it in the
// page once the page has loaded and prints its report as one line, "e2e: {...}". The app stays open, so that
// the check can take its screenshot with the result on screen, and then ends it. Without the variable
// nothing of this runs.
mod bridge;
mod menu;

use tauri::webview::PageLoadEvent;

#[tauri::command]
fn e2e_report(report: serde_json::Value) {
    println!("e2e: {report}");
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // The script is an expression: a final semicolon, as a formatter leaves it, would end it too early.
    let e2e = std::env::var("STANCE_UI_E2E")
        .ok()
        .map(|s| s.trim().trim_end_matches(';').to_string())
        .filter(|s| !s.is_empty());
    tauri::Builder::default()
        .menu(|app| menu::build(app))
        .invoke_handler(tauri::generate_handler![bridge::bridge, e2e_report])
        .on_page_load(move |webview, payload| {
            if let (Some(script), PageLoadEvent::Finished) = (&e2e, payload.event()) {
                println!("e2e: page loaded, running the script");
                let run = format!(
                    "Promise.resolve().then(() => ({script})).then((r) => r, (e) => ({{ ok: false, says: String(e) }}))\
                     .then((report) => window.__TAURI_INTERNALS__.invoke('e2e_report', {{ report }}))"
                );
                if let Err(e) = webview.eval(&run) {
                    println!("e2e: {}", serde_json::json!({ "ok": false, "says": format!("cannot evaluate the script: {e}") }));
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
