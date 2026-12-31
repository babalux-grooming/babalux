const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require(process.env.SHARP_MODULE_PATH || "sharp");

const ROOT = process.cwd();
const MODE = process.argv.includes("--write") ? "write" : "dry-run";
const IMAGE_EXT = /\.(png|jpe?g)$/i;
const TEXT_EXT = /\.(html?|js|mjs|cjs|jsx|ts|tsx|css|json|xml|md|txt|yml|yaml|svg)$/i;
const SKIP_DIRS = new Set([".git", "node_modules", ".next", "dist", "build"]);

async function walk(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function rel(file) {
  return path.relative(ROOT, file).split(path.sep).join("/");
}
function encoded(value) {
  return value.split("/").map(encodeURIComponent).join("/");
}

async function main() {
  const files = await walk(ROOT);
  const images = files.filter(file => IMAGE_EXT.test(file));
  if (images.length === 0) {
    console.log("No PNG/JPG/JPEG files found. Nothing to convert.");
    return;
  }

  const plans = images.map(file => {
    const relative = rel(file);
    const extension = path.extname(file).toLowerCase().slice(1);
    const output = file.replace(IMAGE_EXT, "-" + extension + ".webp");
    return { file, relative, output, outputRelative: rel(output) };
  });

  const outputs = new Set();
  for (const item of plans) {
    if (outputs.has(item.outputRelative)) {
      throw new Error("Output filename collision: " + item.outputRelative);
    }
    outputs.add(item.outputRelative);
    try {
      await fs.access(item.output);
      throw new Error("A WebP file already exists: " + item.outputRelative + ". Stop and review before overwriting.");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  const basenameCounts = new Map();
  for (const item of plans) {
    const base = path.posix.basename(item.relative);
    basenameCounts.set(base, (basenameCounts.get(base) || 0) + 1);
  }
  const replacements = [];
  for (const item of plans) {
    replacements.push([item.relative, item.outputRelative]);
    replacements.push([encoded(item.relative), encoded(item.outputRelative)]);
    const base = path.posix.basename(item.relative);
    if (basenameCounts.get(base) === 1) {
      replacements.push([base, path.posix.basename(item.outputRelative)]);
    }
  }
  replacements.sort((a, b) => b[0].length - a[0].length);

  let oldTotal = 0;
  let newTotal = 0;
  const largest = [];
  for (const item of plans) {
    const input = await fs.readFile(item.file);
    const output = await sharp(input).rotate().webp({
      quality: 90,
      alphaQuality: 100,
      effort: 6
    }).toBuffer();

    oldTotal += input.length;
    newTotal += output.length;
    largest.push({
      file: item.relative,
      originalKB: Math.round(input.length / 1024),
      webpKB: Math.round(output.length / 1024),
      savedPercent: Math.round((1 - output.length / input.length) * 100)
    });

    if (MODE === "write") {
      await fs.mkdir(path.dirname(item.output), { recursive: true });
      await fs.writeFile(item.output, output);
    }
  }

  if (MODE === "write") {
    const textFiles = files.filter(file => TEXT_EXT.test(file));
    let updatedFiles = 0;
    for (const file of textFiles) {
      let content;
      try {
        content = await fs.readFile(file, "utf8");
      } catch {
        continue;
      }
      const original = content;
      for (const [from, to] of replacements) {
        content = content.split(from).join(to);
      }
      if (content !== original) {
        await fs.writeFile(file, content, "utf8");
        updatedFiles++;
      }
    }
    console.log("Converted " + plans.length + " images and updated references in " + updatedFiles + " text files.");
    console.log("Original PNG/JPG files have been retained as backups.");
  } else {
    console.log("DRY RUN ONLY: " + plans.length + " images checked; no files or references changed.");
  }

  const saved = oldTotal - newTotal;
  console.log("Original total: " + (oldTotal / 1024 / 1024).toFixed(2) + " MiB");
  console.log("Estimated WebP total: " + (newTotal / 1024 / 1024).toFixed(2) + " MiB");
  console.log("Estimated saving: " + (saved / 1024 / 1024).toFixed(2) + " MiB (" + (saved / oldTotal * 100).toFixed(1) + "%)");
  console.log("Largest conversions:");
  largest.sort((a, b) => b.originalKB - a.originalKB).slice(0, 20).forEach(item => {
    console.log(item.originalKB + " KB -> " + item.webpKB + " KB (" + item.savedPercent + "%): " + item.file);
  });
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
