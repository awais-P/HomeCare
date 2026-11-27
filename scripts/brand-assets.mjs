// Regenerates the app icons, splash image and favicons from the HomeCare "Doorstep H" mark
// (docs/brand/LOGO_BRIEF.md):   node scripts/brand-assets.mjs
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BLUE = '#1F4FA3';
const AMBER = '#F5A623';
const WHITE = '#FFFFFF';

/** The mark on its 64×64 grid, scaled to `size` and centred on a `canvas`-pixel square. */
const markSvg = ({ canvas, size, color = WHITE, accent = AMBER, background, radius = 0 }) => {
  const offset = (canvas - size) / 2;
  const scale = size / 64;
  const bg = background
    ? `<rect width="${canvas}" height="${canvas}" rx="${canvas * radius}" fill="${background}"/>`
    : '';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}">${bg}
<g transform="translate(${offset} ${offset}) scale(${scale})">
<path fill="${color}" d="M5 28 32 6l27 22v6L32 12 5 34z"/>
<rect fill="${color}" x="13" y="31" width="13" height="26" rx="2"/>
<rect fill="${color}" x="38" y="31" width="13" height="26" rx="2"/>
<path fill="${accent}" d="M26 51v-9l12-10v9z"/></g></svg>`);
};

const outputs = [
  // App icon (Play Store / legacy launchers): full-bleed blue, the launcher applies its own mask.
  ['apps/mobile/assets/images/icon.png', { canvas: 1024, size: 640, background: BLUE }],
  // Android adaptive icon: the mark stays inside the 66% safe zone.
  ['apps/mobile/assets/images/android-icon-foreground.png', { canvas: 1024, size: 500 }],
  ['apps/mobile/assets/images/android-icon-background.png', { canvas: 1024, size: 0, background: BLUE }],
  ['apps/mobile/assets/images/android-icon-monochrome.png', { canvas: 1024, size: 500, accent: WHITE }],
  // Splash: white mark with the amber crossbar on the blue splash background.
  ['apps/mobile/assets/images/splash-icon.png', { canvas: 1024, size: 1024 }],
  // Android notification icon: a white silhouette only.
  ['apps/mobile/assets/images/notification-icon.png', { canvas: 96, size: 80, accent: WHITE }],
  ['apps/mobile/assets/images/favicon.png', { canvas: 48, size: 32, background: BLUE, radius: 0.22 }],
  ['apps/site/public/favicon.png', { canvas: 64, size: 42, background: BLUE, radius: 0.22 }],
  ['apps/admin/public/favicon.png', { canvas: 64, size: 42, background: BLUE, radius: 0.22 }],
  ['docs/brand/homecare-icon-1024.png', { canvas: 1024, size: 676, background: BLUE, radius: 0.22 }],
  // Profile picture (Gmail, WhatsApp, social): full-bleed blue square, mark centred for a circle crop.
  ['docs/brand/homecare-profile-picture.png', { canvas: 1024, size: 580, background: BLUE }],
];

for (const [file, spec] of outputs) {
  const out = join(root, file);
  mkdirSync(dirname(out), { recursive: true });
  await sharp(markSvg(spec)).png().toFile(out);
  console.log('wrote', file);
}
