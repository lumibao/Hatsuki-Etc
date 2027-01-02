/**
 * Generates the HATSUKI brand asset set from the owner-supplied logo:
 *   public/brand/hatsuki-logo.png        (square, trimmed)
 *   public/brand/hatsuki-banner.png      (1200x630 social / OG banner)
 *   public/icons/icon-192.png            (PWA)
 *   public/icons/icon-512.png            (PWA, maskable-safe padding)
 *   public/icons/apple-touch-icon.png    (180x180)
 *   public/icons/admin-192.png / admin-512.png (admin PWA)
 *
 * Run with: node scripts/generate-assets.mjs
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "public/brand/hatsuki-logo-source.jpg");
const brandDir = path.join(root, "public/brand");
const iconDir = path.join(root, "public/icons");
fs.mkdirSync(iconDir, { recursive: true });

const NAVY = "#05081a";

async function squareIcon(size, outFile) {
  const inner = Math.round(size * 0.86);
  const logo = await sharp(src).resize(inner, inner, { fit: "cover" }).png().toBuffer();
  const bg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0b1030"/>
          <stop offset="55%" stop-color="#0a0a1f"/>
          <stop offset="100%" stop-color="#1a0f3d"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="30%" r="60%">
          <stop offset="0%" stop-color="#22e1ff" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#22e1ff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${size}" height="${size}" fill="url(#g)"/>
      <rect width="${size}" height="${size}" fill="url(#glow)"/>
      <rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="${size * 0.22}" fill="none" stroke="#22e1ff" stroke-opacity="0.25"/>
    </svg>`;
  await sharp(Buffer.from(bg))
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(path.join(iconDir, outFile));
  console.log("icon:", outFile, size);
}

async function logoSquare() {
  await sharp(src).resize(512, 512, { fit: "cover" }).png().toFile(path.join(brandDir, "hatsuki-logo.png"));
  console.log("logo png 512");
}

async function banner() {
  const W = 1200;
  const H = 630;
  // Feather the logo's dark JPEG background into the banner with a radial mask.
  const size = 320;
  const maskSvg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="m" cx="50%" cy="50%" r="50%">
        <stop offset="55%" stop-color="#fff" stop-opacity="1"/>
        <stop offset="88%" stop-color="#fff" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </radialGradient></defs>
      <rect width="${size}" height="${size}" fill="url(#m)"/>
    </svg>`;
  const mark = await sharp(src)
    .resize(size, size, { fit: "cover" })
    .ensureAlpha()
    .composite([{ input: Buffer.from(maskSvg), blend: "dest-in" }])
    .png()
    .toBuffer();
  const svg = `
  <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#060a18"/>
        <stop offset="50%" stop-color="#0a0f2b"/>
        <stop offset="100%" stop-color="#150a33"/>
      </linearGradient>
      <linearGradient id="brand" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#22e1ff"/>
        <stop offset="50%" stop-color="#4f8bff"/>
        <stop offset="100%" stop-color="#a472ff"/>
      </linearGradient>
      <radialGradient id="glow1" cx="18%" cy="10%" r="55%">
        <stop offset="0%" stop-color="#a472ff" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#a472ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glow2" cx="88%" cy="95%" r="55%">
        <stop offset="0%" stop-color="#22e1ff" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="#22e1ff" stop-opacity="0"/>
      </radialGradient>
      <pattern id="grid" width="52" height="52" patternUnits="userSpaceOnUse">
        <path d="M52 0H0V52" fill="none" stroke="#6ad6ff" stroke-opacity="0.07" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#grid)"/>
    <rect width="${W}" height="${H}" fill="url(#glow1)"/>
    <rect width="${W}" height="${H}" fill="url(#glow2)"/>
    <rect x="0" y="0" width="${W}" height="4" fill="url(#brand)"/>
    <g font-family="DejaVu Sans, Liberation Sans, Helvetica, Arial, sans-serif">
      <text x="470" y="268" font-size="96" font-weight="bold" letter-spacing="14" fill="url(#brand)">HATSUKI</text>
      <text x="474" y="320" font-size="30" letter-spacing="12" fill="#8f9fc4">INSTANT CODES</text>
      <text x="474" y="392" font-size="30" fill="#c8d4f0">Roblox Robux delivered in minutes</text>
      <text x="474" y="436" font-size="22" fill="#8f9fc4">GCash &amp; Maya · Manual verification · Tracked orders</text>
      <g>
        <rect x="474" y="480" width="212" height="52" rx="26" fill="url(#brand)"/>
        <text x="504" y="514" font-size="22" font-weight="bold" fill="#04101f">hatsuki.store</text>
        <rect x="702" y="480" width="196" height="52" rx="26" fill="none" stroke="#22e1ff" stroke-opacity="0.5"/>
        <text x="730" y="514" font-size="21" fill="#6cf0ff">Instant delivery</text>
      </g>
    </g>
  </svg>`;
  await sharp(Buffer.from(svg))
    .composite([{ input: mark, left: 70, top: 155 }])
    .png()
    .toFile(path.join(brandDir, "hatsuki-banner.png"));
  console.log("banner 1200x630");
}

async function main() {
  await logoSquare();
  await squareIcon(192, "icon-192.png");
  await squareIcon(512, "icon-512.png");
  await squareIcon(180, "apple-touch-icon.png");
  await squareIcon(192, "admin-192.png");
  await squareIcon(512, "admin-512.png");
  await banner();
  // remove every other stale file that is not needed
  console.log("done");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
