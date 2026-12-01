import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
const secs = page.locator(".docx-wrapper > section.docx");
await secs.nth(0).screenshot({ path: "/tmp/render-cover.png" });
await secs.nth(1).screenshot({ path: "/tmp/render-toc.png" });

const targets = [
  ["图2-3 系统实体关系图", "er"],
  ["表2-2 各模块对数据表的访问关系", "t22"],
  ["图3-2 工作台主界面", "fig32"],
  ["图3-3 智能体与模型设置", "fig33"],
  ["图3-4 系统操作流程", "fig34"],
  ["图3-6 用户账号登录", "fig36"],
  ["表4-2 功能验收用例", "t42"],
  ["表B-1 控制面主要接口", "tb1"],
];
for (const [text, name] of targets) {
  const el = page.getByText(text, { exact: false }).first();
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const box = await el.boundingBox();
  const y = Math.max(0, box.y - 420);
  await page.screenshot({ path: `/tmp/render-${name}.png`, clip: { x: 80, y, width: 840, height: 1150 } });
  console.log("shot", name, Math.round(box.y));
}
await browser.close();
