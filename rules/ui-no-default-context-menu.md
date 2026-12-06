---
name: ui-no-default-context-menu
title: "The web view's own context menu never opens: right click and long press open only the app's own designed menus"
audience: everyone
strength: must
enforcedBy: ui-context-menu
verifiedBy: ui-context-menu
---

The app prevents the web view's default context menu everywhere, on every platform (`ownContextMenus` from the widget
set does it once for the page). A right click or a long press opens only a menu the app designed, on an item that has
actions, and nothing elsewhere. A text field and the text of a message keep a minimal designed menu (Copy, Paste), never
the web view's own ("Look Up", "Translate", "Search with Google", "Services").

Do: one `contextmenu` listener on the document that calls `preventDefault`, and the app's own listeners on the items
that have a menu. Don't: leave a part of the page, a field included, to the web view's menu.

The check `context-menu` dispatches a cancelable `contextmenu` event on the page and on one element of every kind (main,
button, link, field, heading, navigation, paragraph, list item, label) of each configured page and state, and refuses
each one whose default is not prevented.

## Why

the web view's menu belongs to the browser, not to the app: it offers actions that mean nothing here, in another style
and language, and it makes a designed app look like a web page.
