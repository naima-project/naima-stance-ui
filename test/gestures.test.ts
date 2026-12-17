import { assertEquals } from "@std/assert";
import { compileModule } from "svelte/compiler";
import typescript from "typescript";
import { fromFileUrl, join, toFileUrl } from "@std/path";

const root = fromFileUrl(new URL("..", import.meta.url)).replace(/[\\/]$/, "");

/** A generated gesture machine (the .svelte.ts and the .ts beside it), its runes compiled as a bundler would. */
// deno-lint-ignore no-explicit-any
async function load(name: string): Promise<any> {
  const base = `${root}/src/lib/machines/${name}/generated/typescript/${name}/${name}`;
  const dir = await Deno.makeTempDir({ dir: root });
  for (const file of [`${name}.ts`, `${name}.svelte.ts`]) {
    const plain =
      typescript.transpileModule(await Deno.readTextFile(`${base.slice(0, base.lastIndexOf("/"))}/${file}`), {
        compilerOptions: { target: typescript.ScriptTarget.ES2022, module: typescript.ModuleKind.ESNext },
      }).outputText;
    const js = file.endsWith(".svelte.ts")
      ? compileModule(plain, { generate: "client", filename: file }).js.code
      : plain;
    await Deno.writeTextFile(`${dir}/${file.replace(/\.ts$/, ".js")}`, js.replace(`./${name}.ts`, `./${name}.js`));
  }
  const module = await import(toFileUrl(join(dir, `${name}.svelte.js`)).href);
  await Deno.remove(dir, { recursive: true });
  return module;
}

Deno.test("the draggable reports a move only when it is permitted, held or not", async () => {
  const { Draggable } = await load("draggable");
  const moved: string[] = [];
  const g = new Draggable({}, { move: (d: string) => moved.push(d) });
  assertEquals(g.view.mode, "IDLE");
  assertEquals(g.travel("DOWN", true), false); // not held: no travel
  assertEquals(g.nudge("UP", true), true); // a button or a key needs no hold
  g.press();
  assertEquals(g.view.mode, "DRAGGING");
  g.travel("DOWN", true);
  g.travel("DOWN", false); // not permitted: nothing reported
  g.nudge("LEFT", false);
  g.release();
  assertEquals(g.view.mode, "IDLE");
  assertEquals(moved, ["UP", "DOWN"]);
});

Deno.test("the pannable pans past the slop, captures once, and swallows the click after a pan only", async () => {
  const { Pannable } = await load("pannable");
  const log: string[] = [];
  const g = new Pannable({}, {
    capture: () => log.push("capture"),
    scroll: () => log.push("scroll"),
    swallow: () => log.push("swallow"),
  });
  g.press();
  g.move(false); // within the slop: still a click
  assertEquals(g.view.mode, "PRESSED");
  g.release();
  g.click();
  assertEquals(log, []);
  g.press();
  g.move(true);
  g.move(false); // once panning, every move scrolls
  assertEquals(g.view.mode, "PANNING");
  g.release();
  assertEquals(g.view.swallow, true);
  g.click();
  g.click(); // the second click passes
  assertEquals(log, ["capture", "scroll", "scroll", "swallow"]);
  assertEquals(g.view.swallow, false);
});
