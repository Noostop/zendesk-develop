/**
 * 从 build/icon.svg 生成 electron-builder 所需的主图标 PNG（1024×1024）。
 * 规范：至少 512×512，推荐 1024×1024；PNG-24，无内嵌 ICC 亦可。
 */
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const svgPath = path.join(root, "build", "icon.svg");
const pngPath = path.join(root, "build", "icon.png");

if (!fs.existsSync(svgPath)) {
  console.error("Missing:", svgPath);
  process.exit(1);
}

const svg = fs.readFileSync(svgPath);
await sharp(svg)
  .resize(1024, 1024)
  .png({ compressionLevel: 9 })
  .toFile(pngPath);

console.log("Wrote", pngPath);
