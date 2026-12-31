// Render the social card with the same fonts, artwork and logo as the website.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

function asset(file, type = "image/png") {
  const bytes = readFileSync(new URL("../" + file, import.meta.url));
  return `data:${type};base64,${bytes.toString("base64")}`;
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<!doctype html>
    <style>
      @font-face { font-family: Inter; src: url(${asset("public/fonts/Inter_700Bold.woff", "font/woff")}); font-weight: 700; }
      @font-face { font-family: Instrument; src: url(${asset("public/fonts/InstrumentSerif_Italic.woff", "font/woff")}); font-style: italic; }
      body { margin: 0; padding: 68px 72px; background: #100f14; color: #fffaf2; }
      body::before {
        content: ""; position: absolute; inset: 0; z-index: -1;
        background: url(${asset("src/assets/lookout.png")}) right center / 106% 100% no-repeat;
        image-rendering: pixelated;
        mask-image: linear-gradient(96deg,transparent 19%,#0001 35%,#0004 48%,black 62%);
      }
      header { display: flex; align-items: center; gap: 12px; }
      header::after {
        content: ""; width: 164px; height: 50px; background: currentColor;
        mask: url(${asset("public/brand/ochre-wordmark-mask.png")}) center / contain no-repeat;
      }
      h1 { margin: 101px 0 0; font: 700 78px/1.06 Inter; letter-spacing: -.06em; }
      em { display: block; color: #ffb54b; font: italic 124px/1.06 Instrument; letter-spacing: -.025em; }
    </style>
    <header><img width="62" height="62" src="${asset("public/brand/ochre-mark.png")}"></header>
    <h1>Write it<em>together.</em></h1><p style="font: 500 26px Inter;color:#fff">A language for people and coding agents.</p>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "public/og-image.jpg", quality: 96 });
} finally {
  await browser.close();
}
