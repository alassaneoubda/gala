// Dev helper: tiles every image of a folder into one labelled JPEG to compare candidates.
// Usage: node scripts/contact-sheet.mjs <folder> <out.jpg>
import { readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [dir, out] = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
const W = 300, H = 400, COLS = 4, LABEL = 28;
const rows = Math.ceil(files.length / COLS);

const tiles = await Promise.all(
  files.map(async (f, i) => {
    const img = await sharp(join(dir, f)).resize(W, H, { fit: "cover" }).toBuffer();
    const label = Buffer.from(
      `<svg width="${W}" height="${LABEL}"><rect width="100%" height="100%" fill="black"/><text x="8" y="20" font-size="16" font-family="Arial" fill="white">${f}</text></svg>`,
    );
    return [
      { input: img, left: (i % COLS) * W, top: Math.floor(i / COLS) * (H + LABEL) },
      { input: label, left: (i % COLS) * W, top: Math.floor(i / COLS) * (H + LABEL) + H },
    ];
  }),
);

await sharp({ create: { width: COLS * W, height: rows * (H + LABEL), channels: 3, background: "#222" } })
  .composite(tiles.flat())
  .jpeg({ quality: 80 })
  .toFile(out);
console.log(out);
