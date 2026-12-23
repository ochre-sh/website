import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";
const site = await preview({preview:{host:"127.0.0.1",port:0}});
const base = `http://127.0.0.1:${site.httpServer.address().port}`;
const shots = process.env.REDESIGN_SCREENSHOTS;
if(shots) await mkdir(shots,{recursive:true});
let browser;
const findings=[];
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),args:["--no-sandbox","--disable-dev-shm-usage"]});
 const widths=[320,375,390,430,768,1024,1280,1440,1920];
 const pages=["/","/playground","/docs","/docs/learn/five-minute-tour","/packages","/features","/benchmarks","/about","/changelog"];
 for(const theme of ["light","dark"]){for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:width<600?844:900},colorScheme:theme,reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  for(const route of pages){
   const response=await page.goto(base+route,{waitUntil:"domcontentloaded"});
   assert.equal(response.status(),200,route);
   await page.locator(".site-shell").waitFor();
   await page.getByRole("heading",{level:1}).first().waitFor();
   await page.evaluate(()=>document.fonts.ready);
   const result=await page.evaluate(()=>({body:document.documentElement.scrollWidth,view:innerWidth,theme:document.documentElement.dataset.theme,
    h1:document.querySelector("h1")?.textContent, overflow:[...document.querySelectorAll("body *")].filter(e=>{const s=getComputedStyle(e);const r=e.getBoundingClientRect();return r.width>1&&r.right>innerWidth+3&&s.position!=="absolute"&&s.position!=="fixed"&&!e.closest("pre,.editor-pane,.output-content,.doc-table-wrap,.editor-stage")}).slice(0,4).map(e=>e.className?.baseVal??e.className)}));
   if(route==="/"){
     const heading=await page.locator(".forge-intro h1").evaluate(h=>{
       const first=h.querySelector(".hero-title-line"), second=h.querySelector("em");
       const f=first.getBoundingClientRect(), e=second.getBoundingClientRect();
       const range=document.createRange(); range.selectNodeContents(first);
       return {lineRects:range.getClientRects().length,firstText:first.textContent,second:f.bottom<=e.top+2,italic:getComputedStyle(second).fontStyle,visibleCodeTop:document.querySelector(".hero-live .editor-pane").getBoundingClientRect().top,firstFits:first.scrollWidth<=first.clientWidth+1};
     });
     assert.equal(heading.firstText,"A language that");
     assert.equal(heading.lineRects,1);
     assert.equal(heading.second,true);
     assert.equal(heading.italic,"italic");
     assert.equal(heading.firstFits,true,`Heading line overflow at ${width}`);
     result.hero=heading;
   }
   findings.push({theme,width,route,...result,errors:[...errors]});
   assert.equal(result.theme,theme);
   // The legacy navigation rule used white text, overriding the theme token.
   // Check the rendered contrast of active desktop links in both themes.
   if(width>820){
     const contrast=await page.locator(".site-navigation .nav-links a.nav-active").evaluateAll(links=>{
       const luminance=(color)=>{const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
       return links.map(a=>{const fg=luminance(getComputedStyle(a).color),bg=luminance(getComputedStyle(a.closest(".site-header")).backgroundColor);return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)});
     });
     assert.ok(contrast.every(r=>r>=4.5),`Active navigation contrast ${theme} ${width} ${route}: ${contrast}`);
   }
   assert.ok(result.body<=width+1,`overflow ${theme} ${width} ${route}: ${JSON.stringify(result)}`);
   if(shots && [390,1440].includes(width)){await page.waitForTimeout(150);await page.screenshot({path:join(shots,`${theme}-${width}-${route==="/"?"home":route.slice(1).replaceAll("/","-")}.png`),fullPage:route==="/",animations:"disabled"});}
  }
  assert.deepEqual(errors,[],`page errors at ${width} ${theme}`);
  await page.close();
  console.log(`PASS ${theme} ${width}px: nine routes, document overflow, H1, no page errors`);
 }}
 const page=await browser.newPage({viewport:{width:390,height:844},colorScheme:"dark",reducedMotion:"reduce"});
 await page.goto(base+"/");
 const theme=page.getByRole("button",{name:/Color theme:/});
 await theme.focus(); await page.keyboard.press("Enter");
 await page.getByRole("menuitemradio",{name:"System"}).waitFor();
 await page.keyboard.press("ArrowDown"); assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),"Light");
 await page.keyboard.press("Escape"); assert.equal(await theme.getAttribute("aria-expanded"),"false");
 assert.equal(await theme.evaluate(el=>el===document.activeElement),true);
 await theme.click(); await page.getByRole("menuitemradio",{name:"Light"}).click();await page.waitForFunction(()=>document.documentElement.dataset.theme==="light");
 await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.theme==="light");
 await theme.click(); await page.getByRole("menuitemradio",{name:"System"}).click();await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");
 await page.getByRole("button",{name:"Site menu"}).click();
 await page.getByRole("navigation",{name:"Primary"}).getByRole("link",{name:"Packages"}).click();
 await page.waitForURL("**/packages");await page.waitForFunction(()=>document.querySelector(".mobile-nav-toggle")?.getAttribute("aria-expanded")==="false");
 await page.close();
 console.log("PASS theme persistence/system and mobile packages navigation.");
}finally{
 if(shots)await writeFile(join(shots,"layout-results.json"),JSON.stringify(findings,null,2));
 await browser?.close();await new Promise(r=>site.httpServer.close(r));
}
