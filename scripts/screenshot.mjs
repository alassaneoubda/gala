// Dev helper: full-page captures at desktop (1440) and mobile (390) widths with the system Edge/Chrome.
// Usage: node scripts/screenshot.mjs <path> [name] [baseUrl]
import { existsSync, mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";

const [path = "/", name = "page", base = "http://localhost:3100"] = process.argv.slice(2);
const executablePath = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
].find(existsSync);

const outDir = ".impeccable/review";
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({ executablePath, headless: true });
try {
  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900, deviceScaleFactor: 1 }],
    ["mobile", { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }],
  ]) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.goto(base + path, { waitUntil: "networkidle0", timeout: 90_000 });
    await page.evaluate(async () => {
      // The sticky reveal footer renders behind the page in a single tall capture.
      document.querySelectorAll("footer").forEach((el) => (el.style.position = "static"));
      // Trigger lazy images, then come back to the top.
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 30_000 }).catch(() => {});
    const file = `${outDir}/${name}-${label}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
    await page.close();
  }
} finally {
  await browser.close();
}
