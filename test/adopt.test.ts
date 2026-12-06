import { assert, assertEquals, assertRejects } from "@std/assert";
import { adopt, status } from "../scripts/adopt.ts";
import { runChecks } from "../checks/run.ts";

Deno.test("a project adopts the stance, keeps its edits, and sees what changed", async () => {
  const project = await Deno.makeTempDir();
  try {
    const lines = await adopt(project, { mood: "dusk" });
    assert(lines.includes("copied src/lib/ui/components/Button.svelte"));
    assert(lines.includes("copied tokens/themes/dark/color.tokens.json"));
    assert(lines.includes("copied tokens/contrast.json"));
    assert(lines.includes("copied src/lib/ui/theme/theme.svelte.ts"));
    const record = JSON.parse(await Deno.readTextFile(`${project}/stance-ui.json`));
    assertEquals(record.mood, "dusk");
    assertEquals(record.stance.version, "0.1.0");
    assert(/^[0-9a-f]{40}/.test(record.stance.commit));

    // What was copied holds to the stance in the project too.
    const fs = await runChecks(project, ["tokens", "contrast", "no-raw-literals", "component-imports"]);
    assertEquals(fs.filter((f) => f.level === "problem"), []);

    // The project edits a widget the stance has not changed: an update keeps the project's version, and status names it.
    await Deno.writeTextFile(`${project}/src/lib/ui/components/Card.svelte`, "<section></section>\n");
    const kept = await adopt(project, {});
    assert(!kept.some((l) => l.includes("Card.svelte")));
    assertEquals(await Deno.readTextFile(`${project}/src/lib/ui/components/Card.svelte`), "<section></section>\n");
    assert((await status(project)).includes("changed in the project: src/lib/ui/components/Card.svelte"));
    // Unless told to overwrite it.
    assert((await adopt(project, { force: true })).includes("updated src/lib/ui/components/Card.svelte"));
    assert((await status(project)).includes("nothing changed on either side"));
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("a file that was never the stance's is not overwritten", async () => {
  const project = await Deno.makeTempDir();
  try {
    await Deno.mkdir(`${project}/tokens`);
    await Deno.writeTextFile(`${project}/tokens/motion.tokens.json`, "{}\n");
    await assertRejects(() => adopt(project, {}), Error, "tokens/motion.tokens.json");
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

/** Runs a task of the project, as its owner would, and fails with its output when it fails. */
Deno.test("a part of the widget set is taken when asked for, with the parts it needs, and holds to the stance", async () => {
  const project = await Deno.makeTempDir();
  try {
    const plain = await Deno.makeTempDir();
    try {
      assert(!(await adopt(plain, { scaffold: false })).some((l) => l.includes("/components/study/")));
    } finally {
      await Deno.remove(plain, { recursive: true });
    }
    const lines = await adopt(project, { parts: ["list"], scaffold: false });
    assert(lines.includes("copied src/lib/ui/components/list/List.svelte"));
    assert(lines.includes("copied src/lib/ui/components/study/Action.svelte"));
    const record = JSON.parse(await Deno.readTextFile(`${project}/stance-ui.json`));
    assertEquals(record.parts, ["list", "study"]);
    assertEquals(record.check.icons.set, "lucide");
    assert(record.check.icons.drawings.includes("src/lib/ui/components/study/Graph.svelte"));
    assert(record.check.allowImports.includes("@codemirror/view"));
    const fs = await runChecks(project, [
      "tokens",
      "contrast",
      "no-raw-literals",
      "component-imports",
      "icons",
      "no-raw-drag",
      "auth-only",
    ]);
    assertEquals(fs.filter((f) => f.level === "problem"), []);
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("--only takes part of an update and leaves the project's own changes alone", async () => {
  const project = await Deno.makeTempDir();
  try {
    await adopt(project, { scaffold: false });
    await Deno.writeTextFile(`${project}/src/lib/ui/components/Card.svelte`, "<section></section>\n");
    const lines = await adopt(project, { only: ["src/lib/components/study"] });
    assert(lines.includes("copied src/lib/ui/components/study/Mosaic.svelte"));
    assert(!lines.some((l) => l.includes("Card.svelte")));
    const record = JSON.parse(await Deno.readTextFile(`${project}/stance-ui.json`));
    assertEquals(record.parts, ["study"]);
    assert(/^[0-9a-f]{40}/.test(record.files["src/lib/ui/components/study/Mosaic.svelte"].commit));
    assertEquals(record.files["src/lib/ui/components/Card.svelte"].commit, undefined);
    assert((await status(project)).includes("changed in the project: src/lib/ui/components/Card.svelte"));
    await assertRejects(() => adopt(project, { only: ["src/nothing"] }), Error, "no file under src/nothing");
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

async function task(project: string, name: string): Promise<void> {
  const out = await new Deno.Command(Deno.execPath(), {
    args: ["task", name],
    cwd: project,
    env: { NO_COLOR: "1" },
    stdout: "piped",
    stderr: "piped",
  }).output();
  const text = new TextDecoder();
  assertEquals(out.code, 0, `deno task ${name}:\n${text.decode(out.stdout)}\n${text.decode(out.stderr)}`);
}

Deno.test("an empty folder adopts the stance, builds, and passes every check with no hand edit", async () => {
  const project = await Deno.makeTempDir();
  try {
    const lines = await adopt(project, { mood: "calm" });
    for (const f of ["deno.json", "package.json", "tsconfig.json", "vite.config.ts", "index.html", "src/App.svelte"]) {
      assert(lines.includes(`created ${f}`), f);
    }
    assert(lines.includes("built src/lib/ui/tokens.css: mood calm, light and dark"));
    await task(project, "build");
    await task(project, "test");
    await task(project, "check");
    const fs = await runChecks(project);
    assertEquals(fs.filter((f) => f.level === "problem"), []);

    // Run again, the scaffold is the project's: nothing of it is overwritten, and each file is named as skipped.
    await Deno.writeTextFile(`${project}/index.html`, "<!doctype html>\n");
    const again = await adopt(project, { scaffold: true });
    assert(again.includes("skipped index.html: the project has one"));
    assertEquals(await Deno.readTextFile(`${project}/index.html`), "<!doctype html>\n");

    // An update never writes the demo files back: the project deleted them, or has its own app.
    await Deno.remove(`${project}/src/machines/counter.ts`);
    await Deno.remove(`${project}/src/machines/counter.svelte.ts`);
    await Deno.remove(`${project}/test/counter.test.ts`);
    const updated = await adopt(project, {});
    assert(updated.every((l) => !/^(created|skipped) /.test(l)), updated.join("\n"));
    for (const f of ["src/machines/counter.ts", "src/machines/counter.svelte.ts", "test/counter.test.ts"]) {
      assertEquals(await Deno.stat(`${project}/${f}`).then(() => true, () => false), false);
    }
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("the scaffold imports the copy where --to put it", async () => {
  const project = await Deno.makeTempDir();
  try {
    await adopt(project, { to: "src/ui" });
    assert((await Deno.readTextFile(`${project}/src/main.ts`)).includes(`from "./ui/store/store.svelte.ts"`));
    assert((await Deno.readTextFile(`${project}/deno.json`)).includes("--out src/ui/tokens.css"));
    await Deno.stat(`${project}/src/ui/tokens.css`);
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("run as a command with --project, adoption writes in that project, whatever form the OS gives its path", async () => {
  const project = await Deno.makeTempDir();
  try {
    const script = new URL("../scripts/adopt.ts", import.meta.url);
    const r = await new Deno.Command(Deno.execPath(), {
      args: ["run", "-A", script.href, "--project", project, "--no-scaffold", "--no-install"],
      stdout: "piped",
      stderr: "piped",
    }).output();
    assertEquals(r.code, 0, new TextDecoder().decode(r.stderr));
    await Deno.stat(`${project}/stance-ui.json`);
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

const sha256 = async (bytes: Uint8Array<ArrayBuffer>) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map((b) => b.toString(16).padStart(2, "0"))
    .join("");

/** A project that adopted the stance, with Card.svelte as an older version of the stance's, which `base` hands back. */
async function olderCopy(project: string) {
  await adopt(project, { scaffold: false });
  const path = `${project}/src/lib/ui/components/Card.svelte`;
  const current = await Deno.readTextFile(path);
  const lines = current.split("\n").filter((l, i, all) => l !== "" || i < all.length - 1);
  assert(lines.length >= 2, "Card.svelte has more than one line");
  const base = lines.slice(0, -1).join("\n") + "\n";
  const bytes = new TextEncoder().encode(base);
  const record = JSON.parse(await Deno.readTextFile(`${project}/stance-ui.json`));
  record.files["src/lib/ui/components/Card.svelte"].sha256 = await sha256(bytes);
  await Deno.writeTextFile(`${project}/stance-ui.json`, JSON.stringify(record));
  await Deno.writeTextFile(path, base);
  return { path, base, current, last: lines.at(-1)!, get: () => Promise.resolve(bytes) };
}

Deno.test("a file changed by the stance and by the project is merged three ways over the copy recorded", async () => {
  const project = await Deno.makeTempDir();
  try {
    const old = await olderCopy(project);
    await Deno.writeTextFile(old.path, "<!-- the project's line -->\n" + old.base);
    const lines = await adopt(project, { scaffold: false, base: old.get });
    assert(lines.includes("merged src/lib/ui/components/Card.svelte"));
    assertEquals(await Deno.readTextFile(old.path), "<!-- the project's line -->\n" + old.current);
    // The next update has the new copy as its base, and nothing to merge.
    assert((await adopt(project, { scaffold: false })).every((l) => !l.includes("Card.svelte")));
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("a real conflict stops the update with nothing written, and names the files and how to keep them", async () => {
  const project = await Deno.makeTempDir();
  try {
    const old = await olderCopy(project);
    await Deno.writeTextFile(old.path, old.base + "<!-- another last line -->\n");
    await Deno.writeTextFile(`${project}/tokens/contrast.json`, "{}\n");
    const before = await Deno.readTextFile(`${project}/stance-ui.json`);
    const error = await assertRejects(
      () => adopt(project, { scaffold: false, base: old.get }),
      Error,
      "Nothing was written",
    );
    assert(error.message.includes("src/lib/ui/components/Card.svelte") && error.message.includes("--own"));
    assertEquals(await Deno.readTextFile(old.path), old.base + "<!-- another last line -->\n");
    assertEquals(await Deno.readTextFile(`${project}/stance-ui.json`), before);
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("files the project owns on purpose are remembered, left alone by every update and never asked about", async () => {
  const project = await Deno.makeTempDir();
  try {
    const old = await olderCopy(project);
    await Deno.writeTextFile(old.path, old.base + "<!-- another last line -->\n");
    const lines = await adopt(project, {
      scaffold: false,
      base: old.get,
      own: ["src/lib/ui/components/Card.svelte", "tokens/"],
    });
    assert(lines.some((l) => l.startsWith("left alone, the project's own:")));
    assertEquals(await Deno.readTextFile(old.path), old.base + "<!-- another last line -->\n");
    const record = JSON.parse(await Deno.readTextFile(`${project}/stance-ui.json`));
    assertEquals(record.owned, ["src/lib/ui/components/Card.svelte", "tokens"]);
    // Remembered: the next update is given nothing, and still leaves them.
    await Deno.writeTextFile(`${project}/tokens/contrast.json`, "{}\n");
    await adopt(project, { scaffold: false, base: old.get });
    assertEquals(await Deno.readTextFile(`${project}/tokens/contrast.json`), "{}\n");
    const said = await status(project);
    assert(said.some((l) => l.startsWith("the project's own, left alone by updates:")));
    assert(
      !said.some((l) =>
        !l.startsWith("the project's own") && (l.includes("contrast.json") || l.includes("Card.svelte"))
      ),
    );
    // Taken back, the file is the stance's again, and the conflict is a conflict again.
    await assertRejects(
      () => adopt(project, { scaffold: false, base: old.get, disown: ["src/lib/ui/components/Card.svelte"] }),
      Error,
      "Card.svelte",
    );
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("a file the project changed and the stance did not is kept by an update, named by status, and overwritten only with --force", async () => {
  const project = await Deno.makeTempDir();
  try {
    await adopt(project, { scaffold: false });
    await Deno.writeTextFile(`${project}/src/lib/ui/components/Card.svelte`, "<section></section>\n");
    const kept = await adopt(project, { scaffold: false });
    assert(!kept.some((l) => l.includes("Card.svelte")));
    assertEquals(await Deno.readTextFile(`${project}/src/lib/ui/components/Card.svelte`), "<section></section>\n");
    assert((await status(project)).includes("changed in the project: src/lib/ui/components/Card.svelte"));
    assert(
      (await adopt(project, { scaffold: false, force: true })).includes("updated src/lib/ui/components/Card.svelte"),
    );
    assert((await status(project)).includes("nothing changed on either side"));
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});

Deno.test("an update keeps what else the record holds: the project's design folder and a tab's descriptions", async () => {
  const project = await Deno.makeTempDir();
  try {
    await adopt(project, {});
    const path = `${project}/stance-ui.json`;
    const record = JSON.parse(await Deno.readTextFile(path));
    await Deno.writeTextFile(
      path,
      JSON.stringify({ ...record, design: { folder: "../design/ui" }, tab: { app: { name: "App" } } }, null, 2) + "\n",
    );
    await adopt(project, {});
    const after = JSON.parse(await Deno.readTextFile(path));
    assertEquals(after.design, { folder: "../design/ui" });
    assertEquals(after.tab, { app: { name: "App" } });
    assertEquals(after.mood, "white");
  } finally {
    await Deno.remove(project, { recursive: true });
  }
});
