/// <reference lib="dom" />
// The reader's zoom: Cmd + / Cmd - / Cmd 0 (Ctrl on Windows and Linux) scale the type and everything sized in rem, not
// the page as a picture, so the layout reflows up to its maximum width; Cmd R asks the app to reload its data, never the
// page, so local UI state stays. The level is app state, so it is a machine in the store, changed only by its
// transitions. Written directly as a .svelte.ts class: a level on a ladder of steps needs no model. Showing the level
// (the root's font size and --text-scale, remembering it, the brief indicator) is its output, carried out by the
// outputs passed to it.

/** The steps of the ladder, as multiples of the reader's own text size. */
export const ZOOM_STEPS: readonly number[] = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

export interface ZoomView {
  /** The level now, 1 being the reader's own text size. */
  readonly level: number;
  /** Whether the brief level indicator is showing. */
  readonly indicating: boolean;
}

export interface ZoomOutputs {
  /** Carries the level out: the page shows its type and rem-sized spacing at this multiple from now on, and remembers it. */
  apply(level: number): void;
  /** Shows the level briefly, and calls `done` when the indicator is to go. */
  indicate(level: number, done: () => void): void;
  /** Reloads the app's data, without reloading the page or losing local UI state. */
  reload(): void;
}

export class Zoom {
  #level: number = $state(1);
  #indicating: boolean = $state(false);
  readonly view: ZoomView;
  readonly #outputs: ZoomOutputs;

  constructor(config: { initial?: number } = {}, outputs: Partial<ZoomOutputs> = {}) {
    this.#outputs = { apply() {}, indicate: (_l, done) => done(), reload() {}, ...outputs };
    if (config.initial !== undefined && ZOOM_STEPS.includes(config.initial)) this.#level = config.initial;
    const level = () => this.#level;
    const indicating = () => this.#indicating;
    this.view = {
      get level() {
        return level();
      },
      get indicating() {
        return indicating();
      },
    };
    this.#outputs.apply(this.#level);
  }

  allowed(event: { type: "zoomIn" | "zoomOut" | "reset" | "reload" }): boolean {
    if (event.type === "zoomIn") return this.#level < ZOOM_STEPS[ZOOM_STEPS.length - 1];
    if (event.type === "zoomOut") return this.#level > ZOOM_STEPS[0];
    if (event.type === "reset") return this.#level !== 1;
    return true;
  }

  #set(level: number) {
    this.#level = level;
    this.#indicating = true;
    this.#outputs.apply(level);
    this.#outputs.indicate(level, () => (this.#indicating = false));
  }

  /** Scale the type and rem-sized spacing up one step.
   * @affordance zoom in: Cmd +, in the View menu
   */
  zoomIn(): boolean {
    if (!this.allowed({ type: "zoomIn" })) return false;
    this.#set(ZOOM_STEPS.find((s) => s > this.#level)!);
    return true;
  }

  /** Scale the type and rem-sized spacing down one step.
   * @affordance zoom out: Cmd -, in the View menu
   */
  zoomOut(): boolean {
    if (!this.allowed({ type: "zoomOut" })) return false;
    this.#set([...ZOOM_STEPS].reverse().find((s) => s < this.#level)!);
    return true;
  }

  /** Back to the reader's own text size.
   * @affordance reset zoom: Cmd 0, in the View menu
   */
  reset(): boolean {
    if (!this.allowed({ type: "reset" })) return false;
    this.#set(1);
    return true;
  }

  /** Reload the app's data; the page, and the state of its controls, stay.
   * @affordance reload: Cmd R, in the View menu
   */
  reload(): boolean {
    this.#outputs.reload();
    return true;
  }
}

/** What a key press asks of the zoom, or null: Cmd or Ctrl with + (or =), -, 0 or R, and no other modifier but Shift. */
export function zoomKey(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey">,
): "zoomIn" | "zoomOut" | "reset" | "reload" | null {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return null;
  if (event.key === "+" || event.key === "=") return "zoomIn";
  if (event.key === "-" || event.key === "_") return "zoomOut";
  if (event.key === "0") return "reset";
  if (event.key === "r" || event.key === "R") return "reload";
  return null;
}

/** The outputs for a page: the root's font size as a percentage (the reader's own size scaled, never pixels) and
 * --text-scale for what draws in its own units, the level kept in localStorage under `key`, an indicator that goes after
 * `ms`, and `reload` for the app's own data. */
export function documentZoom(key: string, reload: () => void, ms = 1200): Partial<ZoomOutputs> {
  return {
    apply(level) {
      const root = document.documentElement;
      root.style.setProperty("font-size", `${level * 100}%`);
      root.style.setProperty("--text-scale", String(level));
      try {
        localStorage.setItem(key, String(level));
      } catch { /* storage may be refused */ }
    },
    indicate(_level, done) {
      setTimeout(done, ms);
    },
    reload,
  };
}

/** The level the person kept under `key`, or 1. */
export function savedZoom(key: string): number {
  try {
    const n = Number(localStorage.getItem(key));
    return ZOOM_STEPS.includes(n) ? n : 1;
  } catch {
    return 1;
  }
}

/** Listens for the zoom keys on `target` and carries them out through `zoom`; returns what stops it. */
export function listenZoomKeys(
  zoom: Zoom,
  target: Pick<EventTarget, "addEventListener" | "removeEventListener"> = window,
): () => void {
  const on = (e: Event) => {
    const event = e as KeyboardEvent;
    const action = zoomKey(event);
    if (!action) return;
    event.preventDefault();
    zoom[action]();
  };
  target.addEventListener("keydown", on);
  return () => target.removeEventListener("keydown", on);
}
