/** Renders public/icons/icon.svg into the PNG sizes the manifest and iOS need. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BG = "#1a4be0";
const OUT = path.join("public", "icons");

async function main() {
  await mkdir(OUT, { recursive: true });
  const svg = await readFile(path.join(OUT, "icon.svg"));

  const render = async (size: number, file: string, padding = 0) => {
    const inner = Math.round(size * (1 - padding * 2));
    const glyph = await sharp(svg).resize(Math.round(inner * 0.6), Math.round(inner * 0.6)).png().toBuffer();
    const png = await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
      .composite([{ input: glyph, gravity: "centre" }])
      .png()
      .toBuffer();
    await writeFile(path.join(OUT, file), png);
    console.log(`wrote ${file}`);
  };

  await render(192, "icon-192.png");
  await render(512, "icon-512.png");
  await render(512, "icon-maskable-512.png", 0.12);
  await render(180, "apple-touch-icon.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
