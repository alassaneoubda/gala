// Downloads the selected free Pexels photos, converts them and the generated images to WebP,
// and writes them to public/images/<category>/. next/image then serves AVIF/WebP at the right size.
// Usage: node scripts/optimize-images.mjs [folder-with-generated-images]
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const generatedDir = process.argv[2] ?? "scripts/generated";
const MAX_WIDTH = 2000;

/** Pexels licence: free for commercial use, no attribution required (credited anyway in CREDITS.md). */
const pexels = [
  { id: 30037379, out: "gala/adolescents-sourire", credit: "Shally Imagery" },
  { id: 15959862, out: "gala/amis-eglise", credit: "Safari Consoler" },
  { id: 39509555, out: "gala/groupe-joie", credit: "Salcap Shots" },
  { id: 34615726, out: "gala/jeune-tenue", credit: "Abdulkadir muhammad sani" },
  { id: 29625823, out: "fashion/defile-ligne", credit: "Usman Umar" },
  { id: 34061064, out: "fashion/tapis-rouge-jeune", credit: "Anchau" },
  { id: 34061070, out: "fashion/tapis-rouge-tenue", credit: "Anchau" },
  { id: 36528615, out: "fashion/robe-soiree", credit: "GOA PHOTOGRAPHY GH" },
  { id: 32703311, out: "podium/tapis-rouge-honneur", credit: "Usman AbdulrasheedGambo" },
  { id: 19643238, out: "gallery/soiree-masques", credit: "Elias Momoh" },
  { id: 37474057, out: "gallery/piste-danse", credit: "basunga visual" },
];

const generated = [
  { file: "hero-ballroom.jpg", out: "hero/salle-gala", upscaleTo: 1920 },
  { file: "podium-runway.jpg", out: "podium/podium-defile" },
  { file: "decoration-table.jpg", out: "decoration/table-gala" },
  { file: "decoration-arch.jpg", out: "decoration/arche-entree" },
];

async function save(input, out, upscaleTo) {
  const target = join("public/images", `${out}.webp`);
  mkdirSync(join("public/images", out.split("/")[0]), { recursive: true });
  let img = sharp(input).rotate();
  const { width = 0 } = await img.metadata();
  if (upscaleTo && width < upscaleTo) img = img.resize({ width: upscaleTo, kernel: "lanczos3" });
  else if (width > MAX_WIDTH) img = img.resize({ width: MAX_WIDTH });
  const info = await img.webp({ quality: 78, effort: 6 }).toFile(target);
  console.log(`${target}  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(0)} Ko`);
}

// Originals already downloaded to scripts/source/<id>.jpg are reused (useful on flaky networks).
for (const p of pexels) {
  const local = join("scripts/source", `${p.id}.jpg`);
  if (existsSync(local)) {
    await save(local, p.out);
    continue;
  }
  const url = `https://images.pexels.com/photos/${p.id}/pexels-photo-${p.id}.jpeg?auto=compress&cs=tinysrgb&w=${MAX_WIDTH}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`${p.id}: HTTP ${res.status}`);
  await save(Buffer.from(await res.arrayBuffer()), p.out);
}

for (const g of generated) {
  const src = join(generatedDir, g.file);
  if (!existsSync(src)) throw new Error(`Image générée introuvable : ${src}`);
  await save(src, g.out, g.upscaleTo);
}

const credits = [
  "# Crédits photos",
  "",
  "Photos libres de droits (licence Pexels : usage commercial gratuit, attribution non obligatoire).",
  "",
  ...pexels.map((p) => `- \`${p.out}.webp\` : ${p.credit}, https://www.pexels.com/photo/${p.id}/`),
  "",
  "Images générées par IA pour le décor et la salle (aucune personne réelle) :",
  "",
  ...generated.map((g) => `- \`${g.out}.webp\``),
  "",
];
writeFileSync("public/images/CREDITS.md", credits.join("\n"));
