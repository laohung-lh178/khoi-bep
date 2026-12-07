// Vẽ icon PWA từ SVG gốc bằng Chromium. Chạy: node scripts/make-icons.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'); const path = require('path');
const svg = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14301F"/><stop offset=".55" stop-color="#24533F"/><stop offset="1" stop-color="#6E9C7F"/></linearGradient>
<radialGradient id="gl" cx=".5" cy=".78" r=".55"><stop offset="0" stop-color="#FFF7ED" stop-opacity=".5"/><stop offset="1" stop-color="#FFF7ED" stop-opacity="0"/></radialGradient>
<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFE8D6"/></linearGradient></defs>
<rect width="512" height="512" rx="${rx}" fill="url(#bg)"/><rect width="512" height="512" rx="${rx}" fill="url(#gl)"/>
<g fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-width="24" opacity=".95">
<path d="M214 246c-38-34 30-62 0-104-18-25-4-48 20-60"/><path d="M290 246c-34-38 40-60 6-110-12-18-2-36 14-44" opacity=".75"/></g>
<path d="M118 334c0-44 66-64 138-64s138 20 138 64-66 62-138 62-138-18-138-62z" fill="url(#mt)" stroke="#1A4231" stroke-width="13"/>
<path d="M166 330c36-24 70 26 112-2 26-17 56-12 70 8" fill="none" stroke="#C98A2E" stroke-width="14" stroke-linecap="round"/>
<path d="M190 362c26 8 70 10 108 0" fill="none" stroke="#6E9C7F" stroke-width="10" stroke-linecap="round"/>
</svg>`;
(async () => {
  fs.writeFileSync(path.join(__dirname, '../../khoi-bep-nha/icons/icon.svg'), svg(112));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux/chrome' }).catch(() => chromium.launch());
  const page = await b.newPage();
  const shot = async (rx, size, file) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg(rx).replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(__dirname, '../../khoi-bep-nha/icons/' + file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  };
  await shot(112, 512, 'icon-512.png'); await shot(112, 192, 'icon-192.png');
  await shot(0, 512, 'maskable-512.png'); await shot(0, 180, 'apple-touch-icon.png'); await shot(112, 32, 'favicon-32.png');
  await b.close(); console.log('ok');
})();
