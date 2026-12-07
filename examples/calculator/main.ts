import { mount } from "svelte";
import { ownContextMenus } from "../../src/lib/chrome.ts";
import { overlayScrollbars } from "../../src/lib/scrollbars.ts";
import "./tokens.css";
import { storeContext } from "../../src/lib/store/store.svelte.ts";
import App from "./App.svelte";
import { makeStore } from "./app.svelte.ts";

overlayScrollbars();
mount(App, { target: document.getElementById("app")!, context: storeContext(makeStore()) });
ownContextMenus();
