import { assertEquals } from "@std/assert";
import type * as Z from "../src/lib/zoom/zoom.svelte.ts";
import { compileModule } from "svelte/compiler";
import typescript from "typescript";
import { fromFileUrl, join, toFileUrl } from "@std/path";

const root = fromFileUrl(new URL("..", import.meta.url)).replace(/[\\/]$/, "");

/** The zoom machine, its types stripped by TypeScript and its runes compiled by Svelte, as a bundler would. */
async function load(): Promise<typeof Z> {
  const ts = await Deno.readTextFile(`${root}/src/lib/zoom/zoom.svelte.ts`);
  const plain = typescript.transpileModule(ts, {
    compilerOptions: { target: typescript.ScriptTarget.ES2022, module: typescript.ModuleKind.ESNext },
  }).outputText;
  const js = compileModule(plain, { generate: "client", filename: "zoom.svelte.js" }).js.code;
  const dir = await Deno.makeTempDir({ dir: root });
  await Deno.writeTextFile(`${dir}/zoom.js`, js);
  const mod = (await import(toFileUrl(join(dir, "zoom.js")).href)) as typeof Z;
  await Deno.remove(dir, { recursive: true });
  return mod;
}

Deno.test("zoom keys scale along the ladder, reset and reload, and show the level", async () => {
  const { Zoom, ZOOM_STEPS } = await load();
  const seen: number[] = [];
  let reloads = 0;
  let shown = 0;
  const z = new Zoom({}, { apply: (l) => seen.push(l), indicate: (l) => (shown = l), reload: () => reloads++ });
  assertEquals(seen, [1]);
  z.zoomIn();
  z.zoomIn();
  assertEquals([z.view.level, shown, z.view.indicating], [1.25, 1.25, true]);
  z.reset();
  assertEquals(z.view.level, 1);
  assertEquals(z.reset(), false);
  z.zoomOut();
  assertEquals(z.view.level, 0.9);
  for (let i = 0; i < 10; i++) z.zoomOut();
  assertEquals(z.view.level, ZOOM_STEPS[0]);
  z.reload();
  assertEquals([reloads, z.view.level], [1, 0.8]);
});

Deno.test("only Cmd or Ctrl with +, =, -, 0 or R is a zoom key", async () => {
  const { zoomKey } = await load();
  const key = (k: string, mods: object = { metaKey: true }) =>
    zoomKey({ key: k, metaKey: false, ctrlKey: false, altKey: false, ...mods });
  assertEquals(["+", "=", "-", "0", "r"].map((k) => key(k)), ["zoomIn", "zoomIn", "zoomOut", "reset", "reload"]);
  assertEquals(key("+", { ctrlKey: true }), "zoomIn");
  assertEquals(key("+", {}), null);
  assertEquals(key("+", { metaKey: true, altKey: true }), null);
  assertEquals(key("a"), null);
});
