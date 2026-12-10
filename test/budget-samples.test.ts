// The speed budget measures again while a timing is over it, so a busy host does not fail it.
import { assertEquals } from "@std/assert";
import { BUDGET } from "../checks/matrix.ts";
import { budgetProblems, type Profile, PROFILE_SAMPLES, sampledProfile } from "../checks/responsive.ts";

const profile = (lcp: number, tbt: number): Profile => ({ lcp, tbt, cls: 0, jsKB: 10, totalKB: 20 });
const nap = () => Promise.resolve();
const sequence = (runs: Profile[]) => {
  let n = 0;
  const measure = () => Promise.resolve(runs[Math.min(n++, runs.length - 1)]);
  return { sample: (budget = BUDGET) => sampledProfile(measure, budget, PROFILE_SAMPLES, nap), count: () => n };
};

Deno.test("a page within the budget is measured once", async () => {
  const s = sequence([profile(1200, 100)]);
  assertEquals((await s.sample()).lcp, 1200);
  assertEquals(s.count(), 1);
});

Deno.test("a slow run from a busy host is forgiven when a later run is within the budget", async () => {
  const s = sequence([profile(2576, 675), profile(1900, 250)]);
  assertEquals(budgetProblems(await s.sample()), []);
  assertEquals(s.count(), 2);
});

Deno.test("each timing keeps its own best run", async () => {
  const s = sequence([profile(2600, 350), profile(2000, 700), profile(2100, 90)]);
  const p = await s.sample();
  assertEquals([p.lcp, p.tbt], [2000, 90]);
});

Deno.test("a page that is slow in every run still fails, after the allowed samples", async () => {
  const s = sequence([profile(4000, 900)]);
  const p = await s.sample();
  assertEquals(s.count(), PROFILE_SAMPLES);
  assertEquals(budgetProblems(p).length, 2);
});

Deno.test("each further measurement waits first", async () => {
  const pauses: number[] = [];
  await sampledProfile(() => Promise.resolve(profile(9000, 900)), BUDGET, 3, (ms) => {
    pauses.push(ms);
    return Promise.resolve();
  });
  assertEquals(pauses.length, 2);
});
