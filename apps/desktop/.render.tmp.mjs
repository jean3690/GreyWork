import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
page.on("pageerror", e=>console.log("ERR", String(e).slice(0,200)));
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
const err = await page.evaluate(()=>window.__err);
if (err) { console.log("RENDER ERR", err); process.exit(1); }
const info = await page.evaluate(() => {
  const secs = [...document.querySelectorAll(".docx-wrapper > section.docx")];
  return secs.map((s,i)=>({ i, h: Math.round(s.getBoundingClientRect().height), text: s.innerText.replace(/\s+/g," ").slice(0,120) }));
});
console.log("pages", info.length);
for (const p of info) console.log(p.i, p.h, p.text);
await browser.close();
