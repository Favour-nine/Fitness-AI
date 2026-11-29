// Regenerates the PNG app icons from public/favicon.svg. Needs: npm i -D sharp
import sharp from 'sharp';
const svg = 'public/favicon.svg';
await sharp(svg).resize(192, 192).png().toFile('public/icon-192.png');
await sharp(svg).resize(512, 512).png().toFile('public/icon-512.png');
await sharp(svg).resize(180, 180).png().toFile('public/apple-touch-icon.png');
// Maskable: extra padding so Android's circle/squircle crop doesn't clip the logo.
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#2b1a3f' } })
  .composite([{ input: await sharp(svg).resize(380, 380).png().toBuffer(), gravity: 'center' }])
  .png().toFile('public/icon-maskable-512.png');
console.log('Icons written to public/');
