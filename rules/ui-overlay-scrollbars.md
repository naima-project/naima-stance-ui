---
name: ui-overlay-scrollbars
title: "Scrollbars show only while scrolling: thin overlay scrollbars that fade, in every document the app draws"
audience: everyone
strength: must
enforcedBy: ui-scrollbars
verifiedBy: ui-scrollbars
---

Every scrolling box of an app, the page included, has an overlay scrollbar, as macOS and iOS draw them: thin, invisible
at rest, shown while the box scrolls and faded out a moment after. Its colour is a design token (the strong border
colour, on a transparent track), so it follows light and dark. It is set once per document, by `overlayScrollbars` from
the widget set (`src/lib/scrollbars.ts`): the shell calls it for the page before the page is first laid out, and every
frame the app serves (a sandboxed view, a preview, a card's body) calls it for its own document, since no style of the
page reaches into a frame. No screen styles its own scrollbars. A box that scrolls sideways to show a row of controls (a
tab strip) may hide its scrollbar altogether (`scrollbar-width: none`), provided a fade at its edge says that more waits
there.

`overlayScrollbars` adds the styles and marks a box with `data-scrolling` while it scrolls. Where `scrollbar-color` is
supported (Chromium, Firefox), the standard properties draw the scrollbar. WebKit (Safari, and the WKWebView of the
desktop app on macOS and iOS) supports `scrollbar-width` but not `scrollbar-color`. When the system draws overlay
scrollbars of its own (a trackpad, iOS), WebKit's are kept, thin. When it draws classic ones, there at all times, the
scrollbar pseudo-elements draw them instead, hidden at rest, with no `scrollbar-width` set (WebKit ignores the
pseudo-elements on a box that sets it); WebKit repaints them only when a custom property of their box changes, so the
thumb's colour is the custom property `--scrollbar-thumb`, and it styles a scrollbar only when it makes one, so a box
that already scrolls has its scrollbar made again. There the hidden track keeps its thin room beside the content.

Do: `overlayScrollbars()` in the shell's `main.ts` before `mount`, and `overlayScrollbars(document)` at the start of a
frame's own script. Don't: `scrollbar-width: thin` or a `::-webkit-scrollbar` rule in a screen, or a frame whose
document draws the engine's own scrollbar.

The check `scrollbars` opens each page in Chromium and, in the page and in every frame it holds, refuses a scrolling box
that draws the engine's own scrollbar, shows its scrollbar at rest, or shows none while it scrolls. WebKit's way is held
by the widget set's test, which counts the pixels WebKit paints. An agent still looks at each screen in light and dark,
in the desktop app too: no scrollbar is visible at rest, and one shows while a box scrolls.

## Why

A permanent scrollbar is a band of chrome that says nothing until the person scrolls, and a different one in every box
makes a calm page look busy. The platforms people know (macOS, iOS, Android) draw overlay scrollbars, so the app looks
at home on each, even when the system is set to show scroll bars always, which a mouse plugged into a Mac does by
itself. A scrollbar set once per document cannot drift from screen to screen; and a frame is a document of its own, so a
rule set only in the page's styles leaves every frame with the engine's classic scrollbar.
