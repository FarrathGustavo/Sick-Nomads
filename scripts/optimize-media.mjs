/**
 * Melhora a nitidez percebida de fotos e vídeos da landing:
 * - Fotos: upscale Lanczos até 1920px de largura (quando menor) + JPEG q92
 * - Vídeos: upscale para 1080p/1920p com leve unsharp + H.264 CRF 18
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMAGE_DIRS = [
  "public/images/experiences",
  "public/images/possibilidades",
  "public/images/testimonials",
];
const VIDEO_DIR = "public/videos/experiences";
const TARGET_W = 1920;
const MIN_UPSCALE_W = 1280;

function findFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {
    throw new Error("ffmpeg não encontrado no PATH");
  }
}

async function optimizeImage(filePath) {
  const meta = await sharp(filePath).metadata();
  const w = meta.width ?? 0;
  if (w >= TARGET_W) {
    await sharp(filePath).jpeg({ quality: 92, mozjpeg: true }).toFile(filePath + ".tmp");
  } else if (w < MIN_UPSCALE_W) {
    const targetW = Math.min(TARGET_W, Math.round(w * (TARGET_W / w)));
    await sharp(filePath)
      .resize({ width: targetW, withoutEnlargement: false, kernel: sharp.kernel.lanczos3 })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile(filePath + ".tmp");
  } else {
    await sharp(filePath).jpeg({ quality: 92, mozjpeg: true }).toFile(filePath + ".tmp");
  }
  fs.renameSync(filePath + ".tmp", filePath);
  const after = await sharp(filePath).metadata();
  console.log(`  ✓ ${path.basename(filePath)}: ${w}px → ${after.width}px`);
}

function optimizeVideo(filePath, ffmpeg) {
  const buf = fs.readFileSync(filePath);
  let vw = 0;
  let vh = 0;
  for (let i = 0; i < buf.length - 8; i++) {
    if (buf.subarray(i + 4, i + 8).toString() === "tkhd") {
      const ver = buf[i + 8];
      const off = ver === 0 ? 84 : 96;
      vw = buf.readUInt32BE(i + off) >> 16;
      vh = buf.readUInt32BE(i + off + 4) >> 16;
      break;
    }
  }

  const landscape = vw >= vh;
  const target = landscape ? "1920:1080" : "1080:1920";
  const tmp = filePath + ".tmp.mp4";

  const vf = [
    `scale=${target}:force_original_aspect_ratio=increase`,
    `crop=${target}`,
    "unsharp=5:5:0.55:5:5:0.0",
  ].join(",");

  execFileSync(
    ffmpeg,
    [
      "-y",
      "-i",
      filePath,
      "-vf",
      vf,
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-preset",
      "slow",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      tmp,
    ],
    { stdio: "pipe" }
  );

  fs.renameSync(tmp, filePath);
  console.log(`  ✓ ${path.basename(filePath)}: ${vw}x${vh} → ${target.replace(":", "x")}`);
}

async function main() {
  const ffmpeg = findFfmpeg();

  console.log("\n📷 Otimizando fotos…");
  for (const dir of IMAGE_DIRS) {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) continue;
    for (const f of fs.readdirSync(abs).filter((x) => /\.jpe?g$/i.test(x))) {
      await optimizeImage(path.join(abs, f));
    }
  }

  // Fundo da seção "O que somos"
  const noronhaBg = path.join(ROOT, "public/images/experiences/noronha.jpg");
  if (fs.existsSync(noronhaBg)) {
    await optimizeImage(noronhaBg);
  }

  console.log("\n🎬 Otimizando vídeos…");
  const videoAbs = path.join(ROOT, VIDEO_DIR);
  for (const f of fs.readdirSync(videoAbs).filter((x) => x.endsWith(".mp4"))) {
    optimizeVideo(path.join(videoAbs, f), ffmpeg);
  }

  console.log("\n✅ Mídia otimizada.\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
