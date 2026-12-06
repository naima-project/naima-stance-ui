import { assert } from "@std/assert";
import { fromFileUrl } from "@std/path";

const read = (p: string) => Deno.readTextFile(fromFileUrl(new URL(`../${p}`, import.meta.url)));

Deno.test("every mood board has a compact control size, above the 24 px target size", async () => {
  for (const mood of ["white", "calm", "dusk"]) {
    const t = JSON.parse(await read(`tokens/moods/${mood}/spacing.tokens.json`)).size;
    assert(t.compact.$value.value >= t.target.$value.value, mood);
    assert(t.compact.$value.value < t.control.$value.value, mood);
  }
});

Deno.test("Button and Dropdown offer a compact density for a fine pointer only; the finger keeps the touch size", async () => {
  const button = await read("src/lib/components/Button.svelte");
  const dropdown = await read("src/lib/components/Dropdown.svelte");
  for (const src of [button, dropdown]) {
    assert(/density\?: "comfortable" \| "compact"/.test(src));
    assert(/@media \(pointer: fine\) \{[^@]*var\(--size-compact\)/.test(src), "compact only under a fine pointer");
  }
  assert(button.includes("pressed?: boolean") && button.includes("aria-pressed={pressed}"));
  for (const field of ["hint?: string", "group?: string", "rule?: boolean"]) assert(dropdown.includes(field), field);
  assert(dropdown.includes('role="separator"'));
});
