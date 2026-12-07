/// <reference lib="dom" />
// Overlay scrollbars (rule ui-overlay-scrollbars): every scrolling box of every document the app draws, a frame it
// serves included, has a thin scrollbar that is invisible at rest, shows while its box scrolls and is gone a moment
// after. `overlayScrollbars` sets it up once for one document: it adds the styles below to the document's head and
// marks a box with `data-scrolling` while it scrolls (the page's own scrolling marks the root). The shell calls it for
// the page, and a frame's own document calls it for itself, since no style of the page reaches into a frame.
//
// Two engines, two ways. Where `scrollbar-color` is supported (Chromium, Firefox), the standard properties do it. WebKit
// (Safari, and the WKWebView of the desktop app on macOS and iOS) supports `scrollbar-width` but not `scrollbar-color`.
// When the system draws overlay scrollbars of its own (a trackpad, macOS's default, iOS), WebKit's are already thin,
// hidden at rest and over the content: they are kept, thin. When it draws classic ones, there at all times (macOS set to
// show scroll bars always, which a plugged mouse does by itself), the root is marked `data-classic-scrollbars` and the
// scrollbar pseudo-elements draw them instead; WebKit ignores those on a box that sets `scrollbar-width`, so then none
// is set. WebKit also does not repaint a scrollbar when only an attribute selector on its box starts or stops matching,
// but does when a custom property of the box changes: so the thumb's colour is the custom property `--scrollbar-thumb`,
// transparent on every element and the visible colour on a box marked as scrolling. And it styles a scrollbar only when
// it makes one, so a box that already scrolls when the mark is set has its scrollbar made again.
//
// A box that scrolls sideways to show a row of controls (a tab strip) may hide its scrollbar with
// `scrollbar-width: none` and a fade at its edge; nothing else styles a scrollbar.

/** The styles of the overlay scrollbars, design tokens only; `overlayScrollbars` adds them to a document. */
export const OVERLAY_SCROLLBARS_CSS = `
:where(*) { --scrollbar-thumb: transparent; }
:where([data-scrolling]) { --scrollbar-thumb: var(--color-border-strong); }
@supports (scrollbar-color: transparent transparent) {
  :where(*) { scrollbar-width: thin; scrollbar-color: var(--scrollbar-thumb) transparent; }
}
@supports not (scrollbar-color: transparent transparent) {
  :where(:root:not([data-classic-scrollbars]), :root:not([data-classic-scrollbars]) *) { scrollbar-width: thin; }
  :where(:root[data-classic-scrollbars], :root[data-classic-scrollbars] *)::-webkit-scrollbar {
    width: var(--space-sm); height: var(--space-sm); background: transparent;
  }
  :where(:root[data-classic-scrollbars], :root[data-classic-scrollbars] *)::-webkit-scrollbar-track,
  :where(:root[data-classic-scrollbars], :root[data-classic-scrollbars] *)::-webkit-scrollbar-corner {
    background: transparent;
  }
  :where(:root[data-classic-scrollbars], :root[data-classic-scrollbars] *)::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb); border-radius: var(--radius-full);
  }
}
[data-scrollbar-probe] {
  position: fixed; inset-block-start: 0; inset-inline-start: 0; inline-size: 50%; block-size: 50%;
  overflow: scroll; visibility: hidden; pointer-events: none;
}
`;

/** How long a box keeps its scrollbar after its last scroll, in ms: a moment, as macOS and iOS do. */
export const SCROLLBAR_LINGER_MS = 900;

/** The attribute that marks the `<style>` element `overlayScrollbars` adds, so that a second call adds no other. */
const MARK = "data-overlay-scrollbars";

/**
 * Sets up overlay scrollbars in one document: adds their styles (once) and marks each box with `data-scrolling` while
 * it scrolls and `linger` ms after. In WebKit, `classic` says whether the system draws classic scrollbars, there at all
 * times; by default a probe measures it (a box that always scrolls, whose scrollbar takes room only if classic).
 * Returns what removes the listener and the styles it added.
 */
export function overlayScrollbars(
  doc: Document = document,
  linger = SCROLLBAR_LINGER_MS,
  classic?: boolean,
): () => void {
  let style = doc.head.querySelector(`style[${MARK}]`);
  const added = !style;
  if (!style) {
    style = doc.createElement("style");
    style.setAttribute(MARK, "");
    style.textContent = OVERLAY_SCROLLBARS_CSS;
    // First in the head: the app's own styles come after it, so a tab strip's `scrollbar-width: none` wins.
    doc.head.prepend(style);
    const view = doc.defaultView;
    if (view && !view.CSS.supports("scrollbar-color", "transparent transparent")) {
      if (classic === undefined) {
        const probe = doc.createElement("div");
        probe.setAttribute("data-scrollbar-probe", "");
        (doc.body ?? doc.documentElement).append(probe);
        classic = probe.offsetWidth - probe.clientWidth > 0;
        probe.remove();
      }
      if (classic) {
        doc.documentElement.setAttribute("data-classic-scrollbars", "");
        // Each box that already scrolls is made again, by hiding its overflow for one layout, and keeps where it was
        // scrolled to; the root's scrollbar is the page's, whatever its overflow says.
        for (const box of [doc.documentElement, ...doc.body?.querySelectorAll("*") ?? []]) {
          const s = view.getComputedStyle(box);
          if (box !== doc.documentElement && !/auto|scroll/.test(s.overflowX + s.overflowY)) continue;
          const { scrollTop, scrollLeft } = box;
          const was = box.getAttribute("style");
          (box as HTMLElement).style.setProperty("overflow", "hidden", "important");
          void box.scrollTop; // reading where it is scrolled to lays the box out, without its scrollbar
          if (was === null) box.removeAttribute("style");
          else box.setAttribute("style", was);
          box.scrollTop = scrollTop;
          box.scrollLeft = scrollLeft;
        }
      }
    }
  }
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  const on = (event: Event) => {
    const target = event.target;
    // The document itself scrolls for the page: its scrollbar is the root's.
    const box = target && (target as Node).nodeType === 1 ? target as Element : doc.documentElement;
    box.setAttribute("data-scrolling", "");
    clearTimeout(timers.get(box));
    timers.set(
      box,
      setTimeout(() => {
        box.removeAttribute("data-scrolling");
        timers.delete(box);
      }, linger),
    );
  };
  doc.addEventListener("scroll", on, { capture: true, passive: true });
  return () => {
    doc.removeEventListener("scroll", on, { capture: true });
    for (const [box, t] of timers) {
      clearTimeout(t);
      box.removeAttribute("data-scrolling");
    }
    timers.clear();
    if (added) {
      style?.remove();
      doc.documentElement.removeAttribute("data-classic-scrollbars");
    }
  };
}
