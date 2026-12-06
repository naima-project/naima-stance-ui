// The app's chrome is not the web view's: its context menu never opens by itself. `ownContextMenus` prevents the
// default on every right click and long press in the page (and the text fields' too: their Copy and Paste are the
// app's own, designed menu). What the app wants to open there, it opens from its own `contextmenu` listener, which
// runs first. The stance's check `context-menu` dispatches `contextmenu` on every kind of element and fails when the
// default is not prevented.

/** Prevents the web view's default context menu everywhere in the page; returns what removes it. */
export function ownContextMenus(
  target: Pick<EventTarget, "addEventListener" | "removeEventListener"> = document,
): () => void {
  const on = (event: Event) => event.preventDefault();
  target.addEventListener("contextmenu", on);
  return () => target.removeEventListener("contextmenu", on);
}
