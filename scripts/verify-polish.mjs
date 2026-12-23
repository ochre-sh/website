import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";
const site = await preview({preview:{host:"127.0.0.1",port:0}});
const base = `http://127.0.0.1:${site.httpServer.address().port}`;
const screenshots=process.env.POLISH_SCREENSHOTS;
if(screenshots)await mkdir(screenshots,{recursive:true});
const results=[];
let browser;
function near(a,b,name){assert.ok(Math.abs(a-b)<.6,`${name}: ${a}, expected ${b}`)}
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:["--no-sandbox","--disable-dev-shm-usage"]});
 for(const theme of ["dark","light"])for(const width of [320,375,390,430,768,821,1024,1280,1440,1920]){
   const mobile=width<=820;
   const context=await browser.newContext({viewport:{width,height:mobile?844:900},colorScheme:theme,reducedMotion:"reduce",hasTouch:mobile,deviceScaleFactor:1});
   await context.grantPermissions(["clipboard-read","clipboard-write"],{origin:base});
   const page=await context.newPage();
   await page.goto(base,{waitUntil:"domcontentloaded"});
   await page.locator(".site-shell").waitFor();await page.evaluate(()=>document.fonts.ready);
   const values=await page.evaluate(()=>{
     const box=(sel)=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),s=getComputedStyle(e);return {width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left,font:s.fontSize,weight:s.fontWeight,radius:s.borderRadius,gap:s.gap,visible:s.display!=="none"}};
     const sels=[".hero-ctas .button-gold",".hero-ctas .button-outline",".site-navigation .nav-install",".site-navigation .theme-trigger",".site-navigation .brand-symbol",".site-navigation .brand-wordmark",".footer-brand .brand-symbol",".footer-brand .brand-wordmark",".compact-pg-examples",".compact-pg-run",".compact-pg-expand",".install-copy"];
     return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme,boxes:Object.fromEntries(sels.map(x=>[x,box(x)])),brandGap:getComputedStyle(document.querySelector(".site-navigation .brand")).gap,footerGap:getComputedStyle(document.querySelector(".footer-brand .brand")).gap};
   });
   assert.equal(values.theme,theme);assert.ok(values.scrollWidth<=width+1,`page overflow at ${width}`);
   const a=values.boxes;near(a[".hero-ctas .button-gold"].height,mobile?44:36,"hero primary");
   near(a[".hero-ctas .button-outline"].height,mobile?44:36,"hero secondary");
   assert.equal(a[".hero-ctas .button-gold"].font,"13px");assert.equal(a[".hero-ctas .button-gold"].weight,"500");assert.equal(a[".hero-ctas .button-gold"].radius,"6px");assert.equal(a[".hero-ctas .button-gold"].gap,"6px");
   near(a[".site-navigation .nav-install"].height,mobile?44:34,"Install height");
   near(a[".site-navigation .theme-trigger"].height,mobile?44:34,"theme height");
   near(a[".site-navigation .theme-trigger"].width,mobile?44:34,"theme width");
   near(a[".site-navigation .brand-symbol"].width,mobile?22:24,"header symbol");
   near(a[".site-navigation .brand-symbol"].height,mobile?22:24,"header symbol height");
   near(a[".footer-brand .brand-symbol"].width,24,"footer symbol");
   near(a[".footer-brand .brand-symbol"].height,24,"footer symbol height");
   near(a[".site-navigation .brand-wordmark"].width,width<=400?61:mobile?70:80,"unchanged header wordmark");
   near(a[".footer-brand .brand-wordmark"].width,100,"unchanged footer wordmark");
   assert.equal(values.brandGap,"6px");assert.equal(values.footerGap,"6px");
   for(const selector of [".compact-pg-examples",".compact-pg-run",".compact-pg-expand"])near(a[selector].height,mobile?44:32,selector);
   near(a[".install-copy"].height,mobile?44:36,"copy install");
   assert.equal(await page.locator(".forge-intro a[href*=github]").count(),0,"no duplicate hero GitHub link");
   if(mobile){
     const menu=page.getByRole("button",{name:"Site menu"});
     await menu.click();
     const github=page.locator("#mobile-site-navigation").getByRole("link",{name:"GitHub",exact:true});
     assert.equal(await github.getAttribute("href"),"https://github.com/ochre-sh/ochre");
     assert.equal(await github.isVisible(),true);
     await menu.click();
   }
   const expand=page.getByRole("button",{name:"Open playground",exact:true});
   assert.equal(await expand.getAttribute("title"),"Open playground");
   assert.equal((await expand.textContent()).trim(),"","icon-only expansion");
   // Check distinct 44px touch rectangles; controls are not expanded beyond their boxes.
   for(const group of [[".site-navigation .nav-install",".site-navigation .theme-trigger"],[".hero-ctas .button-gold",".hero-ctas .button-outline"],[".compact-pg-examples",".compact-pg-run",".compact-pg-expand"]]){
     for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
       const p=a[group[i]],q=a[group[j]];assert.ok(p.right<=q.left+.6||q.right<=p.left+.6||p.bottom<=q.top+.6||q.bottom<=p.top+.6,`overlap ${width} ${group[i]} ${group[j]}`);
     }
   }
   if(mobile){
     const painted=await page.evaluate(()=>Object.fromEntries([".hero-ctas .button-gold",".site-navigation .nav-install",".site-navigation .theme-trigger",".compact-pg-run",".compact-pg-expand"].map(selector=>{
       const e=document.querySelector(selector),p=getComputedStyle(e,"::before");return [selector,e.getBoundingClientRect().height-parseFloat(p.top)-parseFloat(p.bottom)];
     })));
     near(painted[".hero-ctas .button-gold"],36,"painted hero action");
     near(painted[".site-navigation .nav-install"],34,"painted install");
     near(painted[".site-navigation .theme-trigger"],34,"painted theme");
     near(painted[".compact-pg-run"],32,"painted run");
     near(painted[".compact-pg-expand"],32,"painted expand");
     const navRects=await page.locator(".nav-right :is(.nav-install,.theme-trigger,.mobile-nav-toggle)").evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height}}));
     assert.ok(navRects.every(r=>r.height>=44));
     for(let i=0;i<navRects.length;i++)for(let j=i+1;j<navRects.length;j++)assert.ok(navRects[i].right<=navRects[j].left+1||navRects[j].right<=navRects[i].left+1);
   }
   await page.getByRole("button",{name:"▶ Run",exact:true}).first().click();
   await page.locator(".hero-live").getByText("1. Ama · Lead",{exact:false}).waitFor();
   await page.evaluate(()=>window.scrollTo(0,0));
   if(screenshots && [320,390,430,1440].includes(width))await page.screenshot({path:join(screenshots,`${theme}-${width}-home.png`),animations:"disabled",fullPage:false});
   await page.locator(".install-copy").click();await page.getByRole("button",{name:"Copied!",exact:true}).waitFor();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/OCHRE_VERSION=v0.1.0-alpha.8/);
   await page.getByRole("button",{name:"Install",exact:true}).waitFor();
   await expand.click();await page.locator(".playground-full").waitFor();
   await page.locator(".playground-full").getByText("1. Ama · Lead",{exact:false}).waitFor();
   const fullHeights=await page.locator(".playground-full .pg-toolbar button").evaluateAll(els=>els.map(e=>e.getBoundingClientRect().height));assert.ok(fullHeights.every(h=>Math.abs(h-(mobile?44:32))<.6),`full toolbar heights ${width}: ${fullHeights}`);
   if(screenshots && [390,1440].includes(width))await page.screenshot({path:join(screenshots,`${theme}-${width}-playground.png`),animations:"disabled",fullPage:false});
   results.push({...values,mobile,fullHeights});await context.close();
   console.log(`PASS ${theme} ${width}px: exact desktop sizes/44px mobile hit boxes, logo, no overlap, real Run, copy and expand`);
 }
}finally{
 if(screenshots)await writeFile(join(screenshots,"measurements.json"),JSON.stringify(results,null,2));
 await browser?.close();await new Promise(r=>site.httpServer.close(r));
}
