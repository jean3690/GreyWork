import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
for (const [text,name] of [["表2-1 系统功能模块划分","t21"],["表3-2 控制面主要环境变量","t32"],["表2-10 sync_object 同步对象表","t210"]]) {
  const el=page.getByText(text,{exact:false}).first();
  await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const b=await el.boundingBox();
  await page.screenshot({path:`/tmp/render-${name}.png`, clip:{x:80,y:Math.max(0,b.y-120),width:840,height:900}});
}
await browser.close();
