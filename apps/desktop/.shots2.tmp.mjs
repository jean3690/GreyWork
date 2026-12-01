import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
const secs = page.locator(".docx-wrapper > section.docx");
await secs.nth(13).screenshot({ path: "/tmp/render-refs.png" });
await secs.nth(16).screenshot({ path: "/tmp/render-appendix.png" });
// 3.1/3.2 page
await secs.nth(10).screenshot({ path: "/tmp/render-ch3.png" });
await browser.close();
