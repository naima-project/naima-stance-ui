// Mounts the app: the store is made once, here, and handed to every component through the context.
import { mount } from "svelte";
import "./lib/ui/tokens.css";
// What the widget set owes the reader's device (the text scale, the touch size, interface text that is not selected).
import "./lib/ui/components/text-scale.css";
import "./lib/ui/components/controls.css";
import { ownContextMenus } from "./lib/ui/chrome.ts";
import { overlayScrollbars } from "./lib/ui/scrollbars.ts";
import { storeContext } from "./lib/ui/store/store.svelte.ts";
import App from "./App.svelte";
import { makeStore } from "./app.svelte.ts";

// Overlay scrollbars for the page, before it is first laid out (rule ui-overlay-scrollbars).
overlayScrollbars();
mount(App, { target: document.getElementById("app")!, context: storeContext(makeStore()) });
ownContextMenus();
