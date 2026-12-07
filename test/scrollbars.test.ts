/// <reference lib="dom" />
// Overlay scrollbars (rule ui-overlay-scrollbars), drawn by the engines themselves: in headless Chromium and, where
// Playwright's WebKit is installed, in WebKit (the desktop app's web view on macOS and iOS), a scrolling box shows no
// scrollbar at rest, shows its thumb while it scrolls, and none again a moment after. What is counted is the pixels the
// engine paints in the thumb's colour, since WebKit can hold a style it does not repaint.
import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Browser, Page } from "playwright";
import { launchChromium } from "../checks/chromium.ts";
import { OVERLAY_SCROLLBARS_CSS, overlayScrollbars, SCROLLBAR_LINGER_MS } from "../src/lib/scrollbars.ts";

const root = fromFileUrl(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
const LINGER = 1500;

// A page with the tokens the styles read (the thumb in pure magenta, to count it) and two scrolling boxes, one of
// which is the page itself.
const PAGE = `<!doctype html><html><head><style>
:root { --color-border-strong: #ff00ff; --space-sm: 8px; --radius-full: 999px; color-scheme: light dark; }
body { margin: 0; background: #fff; }
#box { block-size: 120px; inline-size: 200px; overflow: auto; background: #fff; }
#box > div { block-size: 600px; }
#tall { block-size: 2000px; }
</style></head><body><div id="box"><div></div></div><div id="tall"></div></body></html>`;

// The module's function, run in the page: its source with the constants it reads; `classic` as given, or measured.
const installing = (classic?: boolean) =>
  `const MARK = "data-overlay-scrollbars";
const OVERLAY_SCROLLBARS_CSS = ${JSON.stringify(OVERLAY_SCROLLBARS_CSS)};
const SCROLLBAR_LINGER_MS = ${SCROLLBAR_LINGER_MS};
(${overlayScrollbars.toString()})(document, ${LINGER}, ${classic});`;
const install = installing();

/** The pixels of the box painted in the thumb's colour, read back through a canvas of a blank page. */
async function thumbPixels(browser: Browser, page: Page): Promise<number> {
  const box = (await page.locator("#box").boundingBox())!;
  const png = await page.screenshot({ clip: box });
  const blank = await browser.newPage();
  try {
    return await blank.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 80 && d[i + 2] > 200) n++;
      return n;
    }, `data:image/png;base64,${btoa(String.fromCharCode(...png))}`);
  } finally {
    await blank.close();
  }
}

/** At rest, while scrolling, and after: the thumb's pixels, and the classic gutter a box keeps (0 for an overlay). */
async function lifecycle(
  browser: Browser,
  classic?: boolean,
): Promise<{ rest: number; scrolling: number; after: number; twice: number }> {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  try {
    await page.setContent(PAGE);
    await page.addScriptTag({ content: installing(classic) });
    await page.addScriptTag({ content: installing(classic) });
    const twice = await page.evaluate(() => document.querySelectorAll("style[data-overlay-scrollbars]").length);
    const rest = await thumbPixels(browser, page);
    await page.mouse.move(100, 60);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 20);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(60);
    const scrolling = await thumbPixels(browser, page);
    await page.waitForTimeout(LINGER + 300);
    const after = await thumbPixels(browser, page);
    return { rest, scrolling, after, twice };
  } finally {
    await page.close();
  }
}

Deno.test("overlay scrollbars in Chromium: none at rest, the box marked while it scrolls, unmarked after", async () => {
  const launched = await launchChromium(root);
  if ("problem" in launched) throw new Error(launched.problem);
  const browser = launched.browser;
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
    await page.setContent(PAGE);
    await page.addScriptTag({ content: install });
    const style = () =>
      page.evaluate(() => {
        const s = getComputedStyle(document.getElementById("box")!);
        return {
          width: s.scrollbarWidth,
          color: s.scrollbarColor,
          marked: document.getElementById("box")!.hasAttribute("data-scrolling"),
        };
      });
    const rest = await style();
    assertEquals(rest.width, "thin");
    assert(/^rgba\(0, 0, 0, 0\)/.test(rest.color), `at rest the thumb is transparent, not ${rest.color}`);
    assertEquals(rest.marked, false);
    await page.evaluate(() => (document.getElementById("box")!.scrollTop = 40));
    await page.waitForTimeout(60);
    const scrolling = await style();
    assert(scrolling.marked, "a scrolling box is marked");
    assert(
      /^rgb\(255, 0, 255\)/.test(scrolling.color),
      `while scrolling the thumb is the token, not ${scrolling.color}`,
    );
    // The page itself scrolling marks the root.
    await page.evaluate(() => scrollTo(0, 100));
    await page.waitForTimeout(60);
    assert(await page.evaluate(() => document.documentElement.hasAttribute("data-scrolling")), "the root is marked");
    await page.waitForTimeout(LINGER + 300);
    const after = await style();
    assertEquals(after.marked, false);
    assert(/^rgba\(0, 0, 0, 0\)/.test(after.color), `after scrolling the thumb is transparent, not ${after.color}`);
    // Engines that paint overlay scrollbars of their own (headless Chromium on macOS) show nothing to count; where
    // they paint the classic kind, the thumb shows only while scrolling.
    const seen = await lifecycle(browser);
    assertEquals(seen.twice, 1, "a second call adds no second style");
    assertEquals(seen.rest, 0, "no thumb at rest");
    assertEquals(seen.after, 0, "no thumb a moment after");
  } finally {
    await browser.close();
  }
});

Deno.test("overlay scrollbars in WebKit: none at rest, painted while the box scrolls, gone after", async (t) => {
  const { webkit } = await import("playwright");
  let browser: Browser;
  try {
    browser = await webkit.launch();
  } catch {
    // WebKit is not one of the browsers the checks install: without it, this engine is not seen here.
    await t.step({ name: "WebKit is not installed for Playwright: not run", ignore: true, fn: () => {} });
    return;
  }
  try {
    // The system's own overlay scrollbars (headless WebKit on macOS draws those) are kept: thin, taking no room.
    const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
    await page.setContent(PAGE);
    await page.addScriptTag({ content: install });
    const own = await page.evaluate(() => {
      const box = document.getElementById("box")!;
      return {
        classic: document.documentElement.hasAttribute("data-classic-scrollbars"),
        room: box.offsetWidth - box.clientWidth,
        width: getComputedStyle(box).scrollbarWidth,
      };
    });
    await page.close();
    if (!own.classic) assertEquals(own, { classic: false, room: 0, width: "thin" });
    // Classic scrollbars, as macOS draws them when set to show them always: the pseudo-elements draw them instead.
    const seen = await lifecycle(browser, true);
    assertEquals(seen.twice, 1, "a second call adds no second style");
    assertEquals(seen.rest, 0, "no thumb at rest");
    assert(seen.scrolling > 50, `the thumb is painted while the box scrolls (${seen.scrolling} px)`);
    assertEquals(seen.after, 0, "no thumb a moment after");
  } finally {
    await browser.close();
  }
});
