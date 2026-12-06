---
name: ui-one-app-icon
title: "One designed icon source makes the icon of every platform"
audience: everyone
strength: must
enforcedBy: ui-app-icon
verifiedBy: ui-app-icon
---

The app has one designed icon source, `src-tauri/icons-source.svg` (or `.png`), and every platform's icon is made from
it with `deno task tauri icon <source>`: iOS, Android adaptive, macOS, Windows, Linux, and the web manifest and favicon.
No platform keeps the framework's default or the stance's placeholder icon, and none differs from the source.

The check `app-icon` reads the shell's folder: it refuses a missing source, a source that is the stance's placeholder, a
platform icon file that is missing, and one that is the placeholder's although the source is not.

## Why

the same app has one face: an icon that differs between the phone's home screen and the desktop's dock reads as two
products, and a framework default reads as an unfinished one.
