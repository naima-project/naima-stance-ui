// The checks of the native shell, read from the project's files (nothing is built or run):
//
//   native-menu  a desktop app's Tauri shell sets a menu bar of its own (src/menu.rs, set with `.menu(` on the builder or `set_menu(` in its setup) and never
//                the framework's default (`Menu::default`).
//   app-icon     one designed icon source (src-tauri/icons-source.svg or .png) that is not the stance's placeholder,
//                every platform's icon file present, and none of them the placeholder's.
//
// They look at the shell of the app named by check.platforms.app (its src-tauri folder); an app with none has nothing to
// check. The stance's own example uses the placeholder on purpose and is not held to the icon rule.

import { join, resolve } from "node:path";
import type { Finding } from "./finding.ts";
import type { StanceConfig } from "./config.ts";
import { stanceRootOf } from "./chromium.ts";

export const NATIVE_CHECKS = ["native-menu", "app-icon"] as const;
export type NativeCheck = typeof NATIVE_CHECKS[number];

const STANCE = stanceRootOf(import.meta.url, Deno.build.os === "windows");
/** The icon files every platform's build reads (the desktop ones; the mobile ones are generated from the same source). */
export const ICON_FILES = ["32x32.png", "128x128.png", "128x128@2x.png", "icon.png", "icon.icns", "icon.ico"];

const read = (path: string) => Deno.readTextFile(path).catch(() => null);
const bytes = (path: string) => Deno.readFile(path).catch(() => null);
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

export async function nativeFindings(
  root: string,
  cfg: StanceConfig,
  only: readonly NativeCheck[],
): Promise<Finding[]> {
  if (!cfg.platforms || only.length === 0) return [];
  const app = resolve(root, cfg.platforms.app);
  const shell = join(app, "src-tauri");
  if (!(await Deno.stat(shell).catch(() => null))?.isDirectory) return [];
  const rel = (p: string) => join(cfg.platforms!.app, "src-tauri", p).replaceAll("\\", "/");
  const out: Finding[] = [];
  if (only.includes("native-menu")) {
    const lib = (await read(join(shell, "src", "lib.rs"))) ?? "";
    const menu = await read(join(shell, "src", "menu.rs"));
    if (/Menu::default\s*\(/.test(lib) || (menu !== null && /Menu::default\s*\(/.test(menu))) {
      out.push({
        check: "native-menu",
        level: "problem",
        file: rel("src/lib.rs"),
        message: "the shell uses the framework's default menu: design the menu bar (App, Edit, View, Window, Help)",
      });
    } else if (menu === null || !/(\.menu|\bset_menu)\s*\(/.test(lib)) {
      out.push({
        check: "native-menu",
        level: "problem",
        file: rel("src/lib.rs"),
        message:
          "the shell sets no menu bar of its own: add src/menu.rs (the stance's template has one) and set it with .menu(...) on the builder or set_menu(...) in its setup",
      });
    }
  }
  if (only.includes("app-icon") && resolve(root) !== resolve(STANCE)) {
    const svg = await bytes(join(shell, "icons-source.svg"));
    const png = await bytes(join(shell, "icons-source.png"));
    const source = svg ?? png;
    const template = join(STANCE, "platform", "tauri");
    if (!source) {
      out.push({
        check: "app-icon",
        level: "problem",
        file: rel("icons-source.svg"),
        message:
          "no icon source: keep one designed icon (icons-source.svg or .png) that every platform's icon comes from",
      });
    } else {
      const placeholder = await bytes(join(template, "icons-source.svg"));
      if (placeholder && svg && same(svg, placeholder)) {
        out.push({
          check: "app-icon",
          level: "problem",
          file: rel("icons-source.svg"),
          message: "the icon source is the stance's placeholder: design the app's own icon",
        });
      }
      for (const f of ICON_FILES) {
        const icon = await bytes(join(shell, "icons", f));
        if (!icon) {
          out.push({
            check: "app-icon",
            level: "problem",
            file: rel(`icons/${f}`),
            message: "missing: generate every platform's icons from the source (deno task tauri icon <source>)",
          });
          continue;
        }
        const def = await bytes(join(template, "icons", f));
        if (def && same(icon, def) && !(placeholder && svg && same(svg, placeholder))) {
          out.push({
            check: "app-icon",
            level: "problem",
            file: rel(`icons/${f}`),
            message:
              "is the placeholder's, not made from the app's icon source: generate again (deno task tauri icon <source>)",
          });
        }
      }
    }
  }
  return out;
}
