---
name: ui-native-app-menu
title: "A desktop app ships a designed native menu bar, never the framework's default"
audience: everyone
strength: must
enforcedBy: ui-native-menu
verifiedBy: ui-native-menu
---

The desktop shell sets a menu bar of its own: on macOS App, Edit, View, Window and Help, each with the items people
expect and the app's own; on Windows and Linux the same menus in the window. The stance's Tauri template has it in
`src-tauri/src/menu.rs`, set with `.menu(...)` on the builder; the app adds its items there. The shell never keeps the
framework's default menu (`Menu::default`), whose leftovers belong to no app.

The check `native-menu` reads the shell of the app named in `check.platforms.app` and refuses one that sets no menu of
its own or that uses the default.

## Why

the menu bar is the first thing the system shows of an app, and the one place the keyboard shortcuts are listed. A
default menu shows the framework's items under the app's name.
