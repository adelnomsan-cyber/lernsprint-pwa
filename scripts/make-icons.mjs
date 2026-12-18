// Renders the app icon at the sizes the manifest needs, using Playwright so the
// repository carries real PNG icons without an image toolchain.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#14459c"/>
  <text x="256" y="330" font-family="system-ui, sans-serif" font-size="220" font-weight="700"
        fill="#ffffff" text-anchor="middle">LS</text>
</svg>`;

const MASKABLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#14459c"/>
  <text x="256" y="316" font-family="system-ui, sans-serif" font-size="150" font-weight="700"
        fill="#ffffff" text-anchor="middle">LS</text>
</svg>`;

async function shoot(svg, size, path) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`,
  );
  await page.screenshot({ path, omitBackground: false });
  await browser.close();
}

await shoot(ICON_SVG, 192, 'public/icons/icon-192.png');
await shoot(ICON_SVG, 512, 'public/icons/icon-512.png');
await shoot(MASKABLE_SVG, 512, 'public/icons/icon-maskable-512.png');

// A small apple-touch-icon reuses the 192 icon.
writeFileSync('public/icons/apple-touch-icon.png', (await import('node:fs')).readFileSync('public/icons/icon-192.png'));
console.log('icons written');
