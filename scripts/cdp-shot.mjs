// Dev helper: decodes a saved CDP Page.captureScreenshot response and lays a tall page out
// as side-by-side columns so it can be reviewed in one image.
// Usage: node scripts/cdp-shot.mjs <cdp-response.json> <out.jpg> [columns]
import { readFileSync } from "node:fs";
import sharp from "sharp";

const [input, out, colsArg] = process.argv.slice(2);
let buf;
if (input.endsWith(".json")) {
  const json = JSON.parse(readFileSync(input, "utf8"));
  buf = Buffer.from(json.data ?? json.result?.data, "base64");
} else {
  buf = await sharp(input).resize({ width: Number(process.argv[5] ?? 576) }).toBuffer();
}
const cols = Number(colsArg ?? 3);
const { width, height } = await sharp(buf).metadata();
const segH = Math.ceil(height / cols);
const gap = 12;

const parts = await Promise.all(
  Array.from({ length: cols }, async (_, i) => {
    const top = i * segH;
    const h = Math.min(segH, height - top);
    return { input: await sharp(buf).extract({ left: 0, top, width, height: h }).toBuffer(), left: i * (width + gap), top: 0 };
  }),
);

await sharp({ create: { width: cols * width + (cols - 1) * gap, height: segH, channels: 3, background: "#333" } })
  .composite(parts)
  .jpeg({ quality: 80 })
  .toFile(out);
console.log(out, `${width}x${height} → ${cols} colonnes`);
