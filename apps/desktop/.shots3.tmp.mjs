import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
const secs = page.locator(".docx-wrapper > section.docx");
await secs.nth(2).screenshot({ path: "/tmp/render-task.png" });
await secs.nth(3).screenshot({ path: "/tmp/render-review.png" });
await browser.close();
