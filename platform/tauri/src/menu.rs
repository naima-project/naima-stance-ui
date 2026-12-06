// The native menu bar of a desktop app: designed, never the framework's default. App, Edit, View, Window and Help,
// each with the items people expect and the app's own: add the app's items to a submenu here. The stance's check
// `native-menu` refuses a shell without a menu of its own.

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Runtime};

pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let name = app.package_info().name.clone();
    let about = PredefinedMenuItem::about(app, None, None)?;
    let hide = PredefinedMenuItem::hide(app, None)?;
    let hide_others = PredefinedMenuItem::hide_others(app, None)?;
    let quit = PredefinedMenuItem::quit(app, None)?;
    let rule = PredefinedMenuItem::separator(app)?;
    let rule_two = PredefinedMenuItem::separator(app)?;
    let app_menu = Submenu::with_items(app, &name, true, &[&about, &rule, &hide, &hide_others, &rule_two, &quit])?;

    let undo = PredefinedMenuItem::undo(app, None)?;
    let redo = PredefinedMenuItem::redo(app, None)?;
    let cut = PredefinedMenuItem::cut(app, None)?;
    let copy = PredefinedMenuItem::copy(app, None)?;
    let paste = PredefinedMenuItem::paste(app, None)?;
    let select_all = PredefinedMenuItem::select_all(app, None)?;
    let edit_rule = PredefinedMenuItem::separator(app)?;
    let edit = Submenu::with_items(app, "Edit", true, &[&undo, &redo, &edit_rule, &cut, &copy, &paste, &select_all])?;

    let fullscreen = PredefinedMenuItem::fullscreen(app, None)?;
    let view = Submenu::with_items(app, "View", true, &[&fullscreen])?;

    let minimize = PredefinedMenuItem::minimize(app, None)?;
    let maximize = PredefinedMenuItem::maximize(app, None)?;
    let close = PredefinedMenuItem::close_window(app, None)?;
    let window = Submenu::with_items(app, "Window", true, &[&minimize, &maximize, &close])?;

    let help_item = MenuItem::with_id(app, "help", format!("{name} Help"), true, None::<&str>)?;
    let help = Submenu::with_items(app, "Help", true, &[&help_item])?;

    Menu::with_items(app, &[&app_menu, &edit, &view, &window, &help])
}
