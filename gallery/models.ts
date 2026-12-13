// The Models tab's widgets laid out wide, as the Naima UI lays them: one study as a mosaic of cards. Open
// models.html on the gallery's dev server (or its build); the design pass of the widgets is judged on this page.
import { mount } from "svelte";
import "./tokens.css";
import { storeContext } from "../src/lib/store/store.svelte.ts";
import Models from "./Models.svelte";
import { makeStore } from "./app.svelte.ts";

mount(Models, { target: document.getElementById("app")!, context: storeContext(makeStore()) });
