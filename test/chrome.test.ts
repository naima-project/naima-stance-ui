import { assert, assertEquals } from "@std/assert";
import { runChecks } from "../checks/run.ts";
import { nativeFindings } from "../checks/native.ts";
import { loadConfig } from "../checks/config.ts";
import { fromFileUrl, join } from "@std/path";

const root = fromFileUrl(new URL("./fixtures/chrome", import.meta.url));
const stance = fromFileUrl(new URL("..", import.meta.url));

const messages = async (only: Parameters<typeof runChecks>[1], page: string) =>
  (await runChecks(root, only)).filter((f) => f.level === "problem" && (f.file ?? "").endsWith(page)).map((f) =>
    f.message
  );

Deno.test("the context-menu check refuses a page whose elements leave the web view's menu, and passes one that prevents it", async () => {
  assertEquals(await messages(["context-menu"], "good.html"), []);
  const bad = await messages(["context-menu"], "bad.html");
  assert(bad.some((m) => m.includes("the page opens the web view's own context menu")), JSON.stringify(bad));
  assert(bad.some((m) => m.includes('button "Save"')), JSON.stringify(bad));
});

Deno.test("the selection check refuses selectable interface text, and passes where only content selects", async () => {
  assertEquals(await messages(["selection"], "good.html"), []);
  const bad = await messages(["selection"], "bad.html");
  assert(bad.some((m) => m.includes('button "Save" can be selected')), JSON.stringify(bad));
  assert(bad.some((m) => m.includes('"Title" can be selected')), JSON.stringify(bad));
  assert(!bad.some((m) => m.includes("A document")), "an article's heading is content");
});

/** A project whose shell is a copy of the stance's template, changed by `edit`. */
async function shell(edit: (dir: string) => Promise<void>) {
  const dir = await Deno.makeTempDir();
  await Deno.writeTextFile(
    join(dir, "stance-ui.json"),
    JSON.stringify({
      check: { tokens: "tokens", widgets: [], components: [], store: [], platforms: { app: ".", e2e: null } },
    }),
  );
  await Deno.mkdir(join(dir, "src-tauri/src"), { recursive: true });
  await Deno.mkdir(join(dir, "src-tauri/icons"), { recursive: true });
  const template = join(stance, "platform/tauri");
  for (const f of ["src/lib.rs", "src/menu.rs", "icons-source.svg"]) {
    await Deno.copyFile(join(template, f), join(dir, "src-tauri", f));
  }
  for await (const e of Deno.readDir(join(template, "icons"))) {
    if (e.isFile) await Deno.copyFile(join(template, "icons", e.name), join(dir, "src-tauri/icons", e.name));
  }
  await edit(dir);
  const found = await nativeFindings(dir, await loadConfig(dir), ["native-menu", "app-icon"]);
  await Deno.remove(dir, { recursive: true });
  return found.map((f) => `${f.check}: ${f.message}`);
}

Deno.test("the native-menu check wants a menu bar of the shell's own, never the default", async () => {
  assertEquals((await shell(async () => {})).filter((m) => m.startsWith("native-menu")), []);
  const none = await shell(async (d) => {
    const lib = join(d, "src-tauri/src/lib.rs");
    await Deno.writeTextFile(lib, (await Deno.readTextFile(lib)).replace(".menu(|app| menu::build(app))", ""));
  });
  assert(none.some((m) => m.startsWith("native-menu: the shell sets no menu bar of its own")), JSON.stringify(none));
  // A shell that sets its menu in its setup, as a shell whose menu needs the running app does, has one of its own.
  const inSetup = await shell(async (d) => {
    const lib = join(d, "src-tauri/src/lib.rs");
    await Deno.writeTextFile(
      lib,
      (await Deno.readTextFile(lib)).replace(
        ".menu(|app| menu::build(app))",
        ".setup(|app| { app.set_menu(menu::build(app.handle())?)?; Ok(()) })",
      ),
    );
  });
  assertEquals(inSetup.filter((m) => m.startsWith("native-menu")), []);
  const dflt = await shell(async (d) => {
    const lib = join(d, "src-tauri/src/lib.rs");
    await Deno.writeTextFile(lib, (await Deno.readTextFile(lib)).replace("menu::build(app)", "Menu::default(app)"));
  });
  assert(dflt.some((m) => m.includes("framework's default menu")), JSON.stringify(dflt));
});

Deno.test("the app-icon check wants one designed source and platform icons made from it, not the placeholder's", async () => {
  const placeholder = await shell(async () => {});
  assert(placeholder.some((m) => m.includes("the stance's placeholder")), JSON.stringify(placeholder));
  const own = async (d: string) => {
    await Deno.writeTextFile(join(d, "src-tauri/icons-source.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  };
  const unmade = await shell(own);
  assert(
    unmade.some((m) => m.includes("is the placeholder's, not made from the app's icon source")),
    JSON.stringify(unmade),
  );
  const missing = await shell(async (d) => {
    await own(d);
    for await (const e of Deno.readDir(join(d, "src-tauri/icons"))) {
      if (e.isFile) await Deno.remove(join(d, "src-tauri/icons", e.name));
    }
  });
  assertEquals(missing.filter((m) => m.startsWith("app-icon: missing")).length, 6, JSON.stringify(missing));
  const nosource = await shell(async (d) => await Deno.remove(join(d, "src-tauri/icons-source.svg")));
  assert(nosource.some((m) => m.includes("no icon source")), JSON.stringify(nosource));
});

Deno.test("the scrollbars check refuses a box and a frame with the engine's scrollbar, and passes overlay ones in both", async () => {
  assertEquals(await messages(["scrollbars"], "overlay-scrollbars.html"), []);
  const bad = await messages(["scrollbars"], "classic-scrollbars.html");
  assert(bad.some((m) => /^(?!.*in the frame).*"A list".*engine's own scrollbar/.test(m)), JSON.stringify(bad));
  assert(bad.some((m) => /in the frame .*engine's own scrollbar/.test(m)), JSON.stringify(bad));
});
