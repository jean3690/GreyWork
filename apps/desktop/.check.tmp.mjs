import { chromium } from "playwright-core";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("http://127.0.0.1:8099/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 120000 });
const res = await page.evaluate(() => {
  const secs=[...document.querySelectorAll(".docx-wrapper > section.docx")];
  const out={pages:secs.length, overflow:[], wideImgs:[], wideTables:[], tiny:[]};
  for (const [i,s] of secs.entries()) {
    const sr=s.getBoundingClientRect();
    const cs=getComputedStyle(s);
    const padL=parseFloat(cs.paddingLeft), padR=parseFloat(cs.paddingRight);
    const contentRight=sr.right-padR+2;
    for (const el of s.querySelectorAll("table,img,div,p,span")) {
      const r=el.getBoundingClientRect();
      if (r.width===0) continue;
      if (r.right>contentRight && r.width>10) {
        out.overflow.push({page:i,tag:el.tagName,right:Math.round(r.right),limit:Math.round(contentRight),w:Math.round(r.width),txt:(el.innerText||el.getAttribute("src")||"").slice(0,40)});
      }
    }
    for (const img of s.querySelectorAll("img")) {
      const r=img.getBoundingClientRect();
      out.wideImgs.push({page:i,w:Math.round(r.width),h:Math.round(r.height),src:img.src.slice(-30)});
    }
    for (const t of s.querySelectorAll("table")) {
      const r=t.getBoundingClientRect();
      out.wideTables.push({page:i,w:Math.round(r.width),h:Math.round(r.height),rows:t.rows.length});
    }
  }
  return out;
});
console.log("pages",res.pages);
console.log("overflow count",res.overflow.length);
for (const o of res.overflow.slice(0,30)) console.log("OVF",JSON.stringify(o));
console.log("tables",res.wideTables.length);
for (const t of res.wideTables) console.log("TBL",JSON.stringify(t));
console.log("images",res.wideImgs.length);
for (const im of res.wideImgs) console.log("IMG",JSON.stringify(im));
await browser.close();
