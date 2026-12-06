import { assertEquals } from "@std/assert";
import { runChecks } from "../checks/run.ts";
import { fromFileUrl } from "@std/path";

// Pages with content the browser lays out although it is not drawn or not for the reader: the checks must not
// report it. Each page is clean for the check named; before the fixes each was reported.
const root = fromFileUrl(new URL("./fixtures/rendering", import.meta.url));
const ran = new Map<string, ReturnType<typeof runChecks>>();
const run = async (only: Parameters<typeof runChecks>[1], page: string) => {
  const key = JSON.stringify(only);
  if (!ran.has(key)) ran.set(key, runChecks(root, only));
  return (await ran.get(key)!).filter((f) => f.level === "problem" && (f.file ?? "").endsWith(page)).map((f) =>
    f.message
  );
};

Deno.test("the column check takes the panel beside the main landmark, not one of an app embedded in it", async () => {
  assertEquals(await run(["column"], "embedded.html"), []);
});

Deno.test("the column check centres the column in the window when the panel is closed to no width", async () => {
  assertEquals(await run(["column"], "closed.html"), []);
});

Deno.test("the reflow check skips text cut off inside a picture hidden from assistive technology or inert", async () => {
  const cut = (await run(["reflow"], "hidden.html")).filter((m) => m.includes("cuts its text off"));
  assertEquals(cut, []);
});

Deno.test("the reflow check skips the contents of a closed details element", async () => {
  const over = (await run(["reflow"], "hidden.html")).filter((m) => m.includes("lies over"));
  assertEquals(over, []);
});

Deno.test("the Tab walk skips a control inside a closed details element", async () => {
  const missed = (await run(["a11y"], "hidden.html")).filter((m) => m.includes("cannot be reached with Tab"));
  assertEquals(missed, []);
});

Deno.test("the type-scale check reads the real size of text whose rendering is skipped off screen", async () => {
  const fixed = (await run(["type-scale"], "skipped.html")).filter((m) => m.includes("grows only to"));
  assertEquals(fixed, []);
});

Deno.test("the preferences check does not take all: unset for a use of backdrop-filter", async () => {
  const glass = (await run(["preferences"], "reset.html")).filter((m) => m.includes("backdrop-filter"));
  assertEquals(glass, []);
});
