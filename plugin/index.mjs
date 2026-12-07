// The UI stance as a Naima plugin: its rules, shipped to every agent of a project that loads it, its checks,
// run by `naima check`, and `naima stance-ui`, which copies the stance into the project and says what changed.
//
// It also adds a tab to Naima's new UI, the design tab (plugin/design.mjs): the project's design record, a subtab
// per step of the design method.
//
// Plain JavaScript with no import outside the runtime's own modules, so it loads as it is on Deno, Node and
// Bun. The checks themselves are the stance's TypeScript (checks/), run by Deno in a child process from
// this repository's checkout: add the plugin from git, pinned by commit, so the whole repository is there.
//
// naima.json:
//   { "plugins": { "stance-ui": { "source": { "git": "<this repository>", "commit": "<full commit>", "path": "plugin/index.mjs" },
//                                 "options": { "app": "." } } } }

import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, posix, relative, resolve, sep } from "node:path";
import { readRules } from "./rules.mjs";
import { designTab } from "./design.mjs";

// Contract 4: agent hooks, landing checks that refuse, and the programs a check runs.
const CONTRACT = 4;
/** The examples the stance ships, each a project that follows it (see the README's "Examples"). */
export const EXAMPLES = [
  { name: "calculator", path: "examples/calculator", says: "a four-operation calculator on the calm mood board" },
];

/** Who made the stance, where it is published, its licence and version: what `naima credits` prints (provisional in Naima). */
export const ATTRIBUTION = {
  name: "UI stance",
  homepage: "https://make-become.github.io/",
  source: "https://github.com/naima-project/naima-stance-ui",
  authors: ["make become"],
  license: "MIT",
  version: "0.1.0",
};
const STANCE = fileURLToPath(new URL("..", import.meta.url));

/**
 * The methods the stance contributes, each an ordered list of steps a gate can follow (`naima gate set <gate>
 * --method stance-ui/design`): kept as data in naima-plugin.json, so they can be read without running the plugin.
 */
export const METHODS = JSON.parse(readFileSync(new URL("../naima-plugin.json", import.meta.url), "utf8")).contributes
  .methods;

const CHECKS = [
  {
    name: "ui-tokens",
    runs: "tokens",
    says: "the design tokens follow the W3C Design Tokens (DTCG) format, and every mood board defines the same tokens",
  },
  {
    name: "ui-contrast",
    runs: "contrast",
    says:
      "every colour pair the widgets use reaches 4.5:1 for text and 3:1 for controls and focus rings, in every theme of every mood board",
  },
  {
    name: "ui-no-raw-literals",
    runs: "no-raw-literals",
    says: "components hold no raw colour, size or duration, and read only tokens the mood board defines",
  },
  {
    name: "ui-component-imports",
    runs: "component-imports",
    says: "components import no app logic beyond the store; the widgets of the set not even the store",
  },
  {
    name: "ui-icons",
    runs: "icons",
    says:
      "every icon comes from the one predefined icon set the design method chose (check.icons): no inline SVG drawn by hand, no other icon library",
  },
  {
    name: "ui-svelte-check",
    runs: "svelte-check",
    says: "svelte-check passes: types hold, and nothing writes the store around its transitions",
  },
  {
    name: "ui-no-raw-drag",
    runs: "no-raw-drag",
    says:
      "only the widget set's Draggable and Pannable handle dragging, so every drag has the same moves as buttons, keys or scrolling (WCAG 2.2 SC 2.5.7)",
  },
  {
    name: "ui-auth-only",
    runs: "auth-only",
    says:
      "only the widget set's Auth asks for a password or a one-time code, so every sign-in is accessible (WCAG 2.2 SC 3.3.8)",
  },
  {
    name: "ui-transitions",
    runs: "transitions",
    says:
      "agent parity: the registry of transitions is what the machines generate, each says what it does, and every transition a component calls is in it",
  },
  {
    name: "ui-affordances",
    runs: "affordances",
    says:
      "every transition a person takes declares its affordance: the element that offers it, its cue at rest, on hover or focus and on touch, and how a person discovers one that shows nothing at rest",
  },
  {
    name: "ui-layout-in-css",
    runs: "layout-in-css",
    says:
      "layout is the browser's: no script writes a position or a size into a style, and no measured size reaches the layout; a drawing's own SVG coordinates, a pointer's travel in a drag and scrolling stay allowed",
  },
  {
    name: "ui-agent-endpoint",
    runs: "agent-endpoint",
    says:
      "the MCP server's files import no app logic, only the registry and the agent channel, so an agent acts through the page and the store",
  },
  {
    name: "ui-a11y",
    runs: "a11y",
    says:
      "the app's pages pass axe-core at WCAG 2.2 AA in both themes on desktop and phone, every control is reached with Tab and shows its focus, and the page reflows at 320 CSS px",
  },
  {
    name: "ui-target-size",
    runs: "target-size",
    says: "every pointer target is at least 24 by 24 CSS px, or far enough from the others (WCAG 2.2 SC 2.5.8)",
  },
  {
    name: "ui-reduced-motion",
    runs: "reduced-motion",
    says: "nothing moves when the system asks for reduced motion",
  },
  {
    name: "ui-column",
    runs: "column",
    says:
      "in a wide window the page's main column is at most 1400 CSS px and centred: the layout is progressive, never the window's full width",
  },
  {
    name: "ui-reflow",
    runs: "reflow",
    says:
      "no sideways scroll, cut-off text or text over text in any window of the matrix, at 400% zoom, with text at 200% and with the text spacing of WCAG 2.2 SC 1.4.12",
  },
  {
    name: "ui-fluid",
    runs: "fluid",
    says:
      "components adapt to their container, viewport media queries restyle only the page frame, and directions are logical",
  },
  {
    name: "ui-type-scale",
    runs: "type-scale",
    says: "no font size is fixed in pixels, and every text grows with the reader's setting",
  },
  {
    name: "ui-input-modes",
    runs: "input-modes",
    says: "targets are 44 by 44 CSS px for a finger, and nothing is shown only on hover",
  },
  {
    name: "ui-viewport",
    runs: "viewport",
    says:
      "dynamic viewport units, a viewport meta that allows zoom, safe-area insets for fixed bars, and a focused field stays in view with the keyboard up",
  },
  {
    name: "ui-nav",
    runs: "nav",
    says:
      "every destination of the top bar is shown on a wide window, none is behind a catch-all, and a narrow bar stays usable",
  },
  {
    name: "ui-media",
    runs: "media",
    says:
      "images and frames keep their box and fit their size, long lists skip off-screen work, and the layout shift is under 0.1",
  },
  {
    name: "ui-budget",
    runs: "budget",
    says:
      "on a mid-range phone's profile each screen paints within 2.5 s, blocks under 300 ms and stays within its bytes",
  },
  {
    name: "ui-context-menu",
    runs: "context-menu",
    says: "a contextmenu event on every kind of element is prevented: the web view's own menu never opens",
  },
  {
    name: "ui-scrollbars",
    runs: "scrollbars",
    says:
      "in the page and in every frame it holds, each scrolling box's scrollbar is thin, hidden at rest and shown while it scrolls",
  },
  {
    name: "ui-selection",
    runs: "selection",
    says: "interface text (labels, buttons, headings, rows) is not selectable outside the places people copy",
  },
  {
    name: "ui-native-menu",
    runs: "native-menu",
    says: "the desktop shell sets a designed menu bar of its own, never the framework's default",
  },
  {
    name: "ui-app-icon",
    runs: "app-icon",
    says: "one designed icon source, every platform's icon present and made from it, none the placeholder's",
  },
  {
    name: "ui-preferences",
    runs: "preferences",
    says:
      "forced colours keep an edge on controls, more contrast reaches 7:1, and translucent surfaces have a reduced-transparency answer",
  },
];

/** The stance's rules, read from rules/, one Markdown file each (plugin/rules.mjs), as the `rules` point takes them. */
export const RULES = readRules(join(STANCE, "rules"));

/** Runs the stance's checker on the app and returns its findings, or throws with why it could not. */
function runChecker(deno, args, onProgress) {
  return new Promise((done, fail) => {
    const child = spawn(deno, ["run", "-A", "--quiet", join(STANCE, "checks", "cli.ts"), ...args], {
      cwd: STANCE,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => {
      err += d;
      if (onProgress) { for (const l of String(d).split("\n")) if (l.trim()) onProgress(l.trim()); }
    });
    child.on("error", (e) => fail(new Error(`cannot run ${deno}: ${e.message}`)));
    child.on("close", (code) => {
      try {
        // The checker exits 0 or 1 and prints its findings: no output, or any other exit, is a checker that died, never
        // a run without findings.
        if (!out.trim() || (code !== 0 && code !== 1)) throw new Error("no findings printed");
        done({ code, findings: JSON.parse(out.trim().split("\n").pop()) });
      } catch {
        fail(new Error(`the stance's checker exited with ${code}: ${err.trim().split("\n").slice(-3).join(" ")}`));
      }
    });
  });
}

/** Runs a script of the stance with its output passed through, and returns its exit code. */
function runScript(deno, script, args, out, err, stdin = "ignore") {
  return new Promise((done) => {
    const child = spawn(deno, ["run", "-A", "--quiet", join(STANCE, "scripts", script), ...args], {
      cwd: STANCE,
      stdio: [stdin, "pipe", "pipe"],
    });
    child.stdout.on("data", (d) => out(String(d).trimEnd()));
    child.stderr.on("data", (d) => err(String(d).trimEnd()));
    child.on("error", (e) => (err(`cannot run ${deno}: ${e.message}`), done(2)));
    child.on("close", (code) => done(code ?? 2));
  });
}

const where = (f) => `${f.file ?? ""}${f.line ? `:${f.line}` : ""}`;

/** The tools whose edits the hook follows, in Claude Code's terms. */
const EDITS = "Edit|Write|MultiEdit";

/**
 * The Deno that runs Naima, when Naima runs on Deno: a machine may have Deno without it on the PATH (Naima started by
 * its full path). Otherwise "deno", found on the PATH.
 */
function runningDeno() {
  try {
    return globalThis.Deno?.execPath?.() ?? "deno";
  } catch {
    return "deno";
  }
}

export default function stanceUi(options = {}, api = {}) {
  const app = typeof options.app === "string" ? options.app : ".";
  const deno = typeof options.deno === "string" ? options.deno : runningDeno();
  const appRoot = (ctx) => resolve(ctx.root, app);
  const print = (ctx, stream) =>
  (
    line,
  ) => (ctx[stream] ? ctx[stream](line) : (stream === "err" ? console.error : console.log)(line));

  return {
    name: api.plugin ?? "stance-ui",
    kind: "stance",
    examples: EXAMPLES.map((e) => e.path),
    contract: CONTRACT,
    attribution: ATTRIBUTION,
    says:
      "the UI stance by makebecome: logic without UI, one store written by transitions, design tokens in light and dark, accessible at WCAG 2.2 AA, a compositional widget set",
    about:
      "A stance is a set of authored, opinionated choices and rules a project adopts. This one, by makebecome, is about user interfaces: the app's logic is code with no UI; one deep-reactive Svelte 5 store holds every state machine and is written only through their transitions; machines are composed of simpler ones and modelled first; components keep only their own UI state; every colour, size and duration is a DTCG design token; the mood board is chosen at design time, with a light and a dark theme the user can choose; the interface meets EN 301 549 and WCAG 2.2 AA; the widget set is compositional. " +
      "Its rules are listed by `naima rules`; its checks run with `naima check` and need Deno on the PATH, and the browser checks need Playwright's Chromium; `naima stance-ui adopt` copies the widget set, the store and a mood board into the project, and scaffolds what a new project needs to build, test and run (never overwriting a file it has).",
    options: [
      {
        name: "app",
        says: "the folder of the Svelte app, from the project's root: where stance-ui.json is",
        default: ".",
      },
      {
        name: "deno",
        says: "the Deno executable that runs the stance's checks and scripts",
        default: "the Deno that runs Naima, else deno on the PATH",
      },
    ],
    contributes: {
      rules: RULES,
      methods: METHODS,
      // A tab of Naima's new UI: the design record, one subtab per step of the design method.
      "ui-tabs": [designTab({ steps: METHODS[0].steps, app: appRoot })],
      "landing-reports": [{
        name: "ui-stance-checks",
        says:
          "a landing that changes a file the UI stance's checks read (tokens, mood boards, contrast pairs, widgets, components, stance-ui.json) is refused while any of its checks fails on the branch's files",
        runs: [deno],
        // The browser checks take minutes: a line landing runs this report only on the declared landing host.
        heavy: true,
        async refuses(ctx, landing) {
          const root = appRoot(ctx);
          const changed = landing.changed
            .map((f) => relative(root, resolve(ctx.root, f)).split(sep).join(posix.sep))
            .filter((f) => f && !f.startsWith(".."));
          if (!changed.length) return [];
          try {
            const { findings } = await runChecker(deno, [
              "--project",
              root,
              "--changed",
              JSON.stringify(changed),
              "--json",
              // The landing only asks: it writes no record into the checkout it looks at.
              "--no-record",
              "--progress",
            ], (line) => print(ctx, "err")(line));
            return findings.filter((f) => f.level === "problem").map((f) =>
              `${f.check}: ${where(f)}${where(f) ? ": " : ""}${f.message}`
            );
          } catch (e) {
            // A check that cannot run holds the landing: the change was not checked.
            return [`the stance's checks could not run: ${e.message}`];
          }
        },
      }],
      // Naima installs it in the agent tool's settings and removes it with the stance: the stance writes none of the host's files.
      "agent-hooks": [{
        name: "ui-edit-hook",
        says: "after an agent edits tokens, widgets or components, the stance's fast checks run again",
        tool: "claude-code",
        event: "PostToolUse",
        matcher: EDITS,
        command: [api.plugin ?? "stance-ui", "hook"],
      }],
    },
    // A Naima that lacks one of these points still loads the stance, without what it contributes there.
    optional: ["rules", "landing-reports", "methods", "ui-tabs"],
    checks: CHECKS.map((c) => ({
      name: c.name,
      says: c.says,
      runs: [deno],
      async run(ctx) {
        // A checkout without the app, such as a trunk whose app lives on a development line, has nothing to check.
        if (!existsSync(join(appRoot(ctx), "stance-ui.json"))) {
          return [{
            level: "note",
            message:
              `${app} has no stance-ui.json in this checkout: the stance is not adopted here, so nothing is checked`,
            subject: `${app}: not adopted here`,
          }];
        }
        const { findings } = await runChecker(deno, ["--project", appRoot(ctx), "--only", c.runs, "--json"]);
        return findings.map((f) => ({
          level: f.level,
          message: `${where(f)}${where(f) ? ": " : ""}${f.message}`,
          subject: `${where(f)}: ${f.message}`,
        }));
      },
    })),
    commands: [{
      name: "stance-ui",
      says:
        "copies the UI stance into the project, says what the project customized and whether the checks passed since, runs its checks, reruns the fast ones after an agent's edit, builds and drives the app on every platform the machine reaches, or installs the project's pinned Rust into the project",
      usage:
        "naima stance-ui adopt [--mood <name>] [--to <dir>] [--tauri] [--server] [--mcp | --no-mcp] [--own <paths>] [--disown <paths>] [--force] [--scaffold | --no-scaffold] [--no-install] | status | check | hook | platforms [--platforms <list>] | toolchain [--check]",
      options: [
        { name: "--mood", says: "the mood board to copy", default: "white, or the one recorded" },
        { name: "--to", says: "where the widget set and the store go, from the app's folder", default: "src/lib/ui" },
        { name: "--tauri", says: "also copy the Tauri 2 shell to src-tauri/" },
        { name: "--server", says: "also copy the Deno bridge server to server/bridge-server.ts" },
        {
          name: "--mcp",
          says:
            "the project's answer to the design-time question whether agents read and act on the app as an MCP server (agent parity): copy the MCP server, the agent endpoint and the generator of the registry of transitions, scaffold the three tools store, transitions and transition, and record the answer",
        },
        { name: "--no-mcp", says: "record the answer no to that question: none of it is set up" },
        {
          name: "--own",
          says:
            "paths (comma-separated) the project owns on purpose, its desktop shell under its own name, the mood board it chose: updates leave them alone",
        },
        {
          name: "--disown",
          says: "paths (comma-separated) the project takes back from its own: updates copy them again",
        },
        { name: "--force", says: "overwrite files the project changed since they were copied" },
        {
          name: "--scaffold",
          says: "on an update, lay down the files a new project needs (an update never does by itself)",
        },
        {
          name: "--no-scaffold",
          says: "copy the stance only, without the files a new project needs to build, test and run",
        },
        { name: "--no-install", says: "do not install the project's npm packages (deno install) after the copy" },
        { name: "--platforms", says: "with platforms: the platforms to try", default: "every one" },
        { name: "--check", says: "with toolchain: install nothing, only say what is there" },
      ],
      examples: [
        "stance-ui adopt --mood white --tauri",
        "stance-ui status",
        "stance-ui check",
        "stance-ui hook < hook-input.json",
        "stance-ui platforms",
        "stance-ui toolchain",
      ],
      enforces: "nothing: it copies the stance and reports; the checks hold the rules",
      runs: [deno],
      async run(args, ctx) {
        const out = print(ctx, "out");
        const err = print(ctx, "err");
        const [sub, ...rest] = args;
        const project = ["--project", appRoot(ctx)];
        if (sub === "adopt") return runScript(deno, "adopt.ts", [...project, ...rest], out, err);
        if (sub === "status") return runScript(deno, "adopt.ts", [...project, "--status"], out, err);
        if (sub === "toolchain") return runScript(deno, "toolchain.ts", [...project, ...rest], out, err);
        if (sub === "platforms") {
          // Builds and launches the app on every platform this machine reaches: long, so never a Naima check.
          const child = spawn(deno, [
            "run",
            "-A",
            "--quiet",
            join(STANCE, "checks", "cli.ts"),
            ...project,
            "--only",
            "platforms",
            ...rest,
          ], { cwd: STANCE, stdio: ["ignore", "pipe", "pipe"] });
          child.stdout.on("data", (d) => out(String(d).trimEnd()));
          child.stderr.on("data", (d) => err(String(d).trimEnd()));
          return new Promise((done) => {
            child.on("error", (e) => (err(`cannot run ${deno}: ${e.message}`), done(2)));
            child.on("close", (code) => done(code ?? 2));
          });
        }
        if (sub === "check") {
          const { code, findings } = await runChecker(deno, [...project, "--json"]);
          for (const f of findings) out(`${f.level} [${f.check}] ${where(f)}${where(f) ? ": " : ""}${f.message}`);
          if (!findings.length) out("stance ui: no problem");
          return code === 0 ? 0 : 1;
        }
        // An agent tool's hook input on standard input; exits 2 with the problems on standard error, which Claude
        // Code shows the agent.
        if (sub === "hook") {
          return runScript(deno, "hook.ts", [...project, "--root", ctx.root, ...rest], out, err, "inherit");
        }
        err(
          "usage: naima stance-ui adopt [--mood <name>] [--to <dir>] [--tauri] [--server] [--mcp | --no-mcp] [--own <paths>] [--disown <paths>] [--force] [--scaffold | --no-scaffold] [--no-install] | status | check | hook | platforms | toolchain",
        );
        return 2;
      },
    }],
  };
}
