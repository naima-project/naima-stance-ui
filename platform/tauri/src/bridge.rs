// The platform bridge's commands on Tauri. The page's tauriBridge() reaches them all through the one shell command
// `bridge`, which takes the bridge command's name and its arguments as JSON, and answers exactly what the web bridge's
// handler of the same name answers, so the machines see no difference. Add the app's own commands as arms of the match
// in `bridge`: lib.rs registers the one command, never one per bridge command. A feed the page listens to through
// tauriBridge() is the Tauri event of the same name: push each event with `app.emit("<feed>", payload)`.

use serde::Serialize;
use serde_json::Value;

/// Where the app runs: the operating system, as Rust names it, and the shell.
#[derive(Serialize)]
pub struct Description {
    platform: &'static str,
    shell: &'static str,
}

fn describe() -> Description {
    let d = Description { platform: std::env::consts::OS, shell: "tauri" };
    // One line per call, so that a launch log shows the bridge answering.
    println!("bridge: describe -> {} {}", d.platform, d.shell);
    d
}

/// The one shell command the page's bridge invokes: runs the bridge command `command` with `args`. An error is the
/// text the page's BridgeError carries.
#[tauri::command]
pub fn bridge(command: String, args: Value) -> Result<Value, String> {
    let _ = &args;
    match command.as_str() {
        "describe" => serde_json::to_value(describe()).map_err(|e| e.to_string()),
        other => Err(format!("no such command: {other}")),
    }
}
