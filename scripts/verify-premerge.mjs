import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const site = await preview({ preview: { host:"127.0.0.1", port:0 } });
const base = `http://127.0.0.1:${site.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:["--no-sandbox","--disable-dev-shm-usage"]});
  for (const colorScheme of ["light","dark"]) for(const width of [320,375,390,430]){
    const context=await browser.newContext({viewport:{width,height:844},colorScheme,hasTouch:true,isMobile:true,reducedMotion:"reduce"});
    try {
      const page=await context.newPage();
      await page.goto(base); await page.locator(".playground-compact").waitFor();
      const menu=page.getByRole("button",{name:"Site menu"});
      await menu.click();
      const nav=page.locator("#mobile-site-navigation");
      for(const [name,href] of [["Documentation","/docs"],["Playground","/playground#playground"],["Packages","/packages"],["Benchmarks","/benchmarks"],["About","/about"],["Features","/features"],["Changelog","/changelog"],["GitHub","https://github.com/ochre-sh/ochre"]]){
        const link=nav.getByRole("link",{name,exact:true});assert.equal(await link.getAttribute("href"),href);assert.ok(await link.isVisible());
      }
      await menu.click();
      assert.equal(await page.locator(".forge-intro a[href*=github]").count(),0);
      const longCode='say("'+ "0123456789".repeat(20) +'")';
      const checkScroll=async (selector)=>{
        const editor=page.locator(selector+" .editor-textarea"), highlight=page.locator(selector+" .editor-highlight");
        assert.equal(await editor.inputValue(),longCode);
        await editor.scrollIntoViewIfNeeded();
        const size=await editor.evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth}));
        assert.ok(size.scroll>size.client+300,`editor wraps/clips instead of scrolling: ${JSON.stringify(size)}`);
        await editor.evaluate(e=>{e.scrollLeft=0;e.blur();});
        // Use a real touch scroll gesture, rather than only setting scrollLeft.
        const bbox=await editor.boundingBox();
        const cdp=await context.newCDPSession(page);
        const x=Math.floor(bbox.x+bbox.width*.8), y=Math.floor(bbox.y+bbox.height*.35);
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
        for(let i=1;i<=8;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-i*Math.floor(bbox.width*.7/8),y}]});await page.waitForTimeout(45)}
        await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        await page.waitForTimeout(300);
        await page.waitForFunction(sel=>document.querySelector(sel+" .editor-textarea").scrollLeft>40,selector,{timeout:5000});
        const left=await editor.evaluate(e=>e.scrollLeft);
        await page.waitForFunction(([sel,x])=>Math.abs(document.querySelector(sel+" .editor-highlight").scrollLeft-x)<2,[selector,left]);
        assert.ok(await highlight.evaluate(e=>e.scrollWidth>e.clientWidth));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await cdp.detach();
        console.log(`PASS ${colorScheme} ${width}px editor: ${selector} touch scroll ${left}px; highlighting synchronized`);
      };
      await page.locator(".playground-compact .editor-textarea").fill(longCode);
      await checkScroll(".playground-compact");
      await page.getByRole("button",{name:"Open playground",exact:true}).click();
      await page.locator(".playground-full").waitFor();
      await checkScroll(".playground-full");
      assert.equal(await page.locator(".playground-full .editor-textarea").inputValue(),longCode);
      await page.locator(".playground-full").getByRole("button",{name:"▶ Run",exact:true}).click();
      await page.locator(".playground-full").getByText("0123456789".repeat(20),{exact:true}).waitFor();
      await page.goto(base+"/docs/learn/installation-and-first-program");
      await page.getByRole("heading",{level:1}).waitFor();
      const longBlock=page.locator(".doc-code-pre").filter({hasText:"curl"}).first();
      await longBlock.waitFor();
      const dims=await longBlock.evaluate(e=>({w:e.clientWidth,s:e.scrollWidth}));
      assert.ok(dims.s>dims.w,"long installation command must scroll rather than expand page");
      await longBlock.evaluate(e=>{e.scrollLeft=100;});
      assert.ok(await longBlock.evaluate(e=>e.scrollLeft>0));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      console.log(`PASS ${colorScheme} ${width}px: navigation, long code retained/run, docs horizontal scroll`);
    } finally { await context.close(); }
  }
} finally {await browser?.close();await new Promise(r=>site.httpServer.close(r));}
