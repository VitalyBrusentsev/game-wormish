// Renders the critter part layers of src/assets/critters.psd into a sprite atlas.
// Usage: npm run build:critters
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { encodePng } from "./lib/png-encode.mjs";
import { readPsdLayers } from "./lib/psd-layers.mjs";

const PSD_FILE = fileURLToPath(new URL("../src/assets/critters.psd", import.meta.url));
const ATLAS_FILE = fileURLToPath(new URL("../src/assets/critters.png", import.meta.url));
const METADATA_FILE = fileURLToPath(new URL("../src/critter/critter-atlas.ts", import.meta.url));

const PSD_PIXELS_PER_RIG_UNIT = 8.2;
const DOWNSCALE = 2;
const SOLID_ALPHA = 128;
const FEATHER_MARGIN = 8;
const ATLAS_WIDTH = 512;
const ATLAS_PADDING = 2;

const SPRITES = [
  { key: "helmet", layer: "Helmet" },
  { key: "belt", layer: "Belt copy" },
  { key: "collar", layer: "collar copy", anchorShiftUnits: { x: 0, y: 4 } },
  { key: "headRed", layer: "Head - Red" },
  { key: "torsoRed", layer: "Torso - Red" },
  { key: "tail1Red", layer: "Tail 1 - Red" },
  { key: "tail2Red", layer: "Tail 2 - Red" },
  { key: "headBlue", layer: "Head - Blue" },
  { key: "torsoBlue", layer: "Torso - Blue" },
  { key: "tail1Blue", layer: "Tail 1 - Blue" },
  { key: "tail2Blue", layer: "Tail 2 - Blue" },
];

function findSolidBounds(layer) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let y = 0; y < layer.height; y++) {
    for (let x = 0; x < layer.width; x++) {
      if (layer.rgba[(y * layer.width + x) * 4 + 3] <= SOLID_ALPHA) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + 1);
      maxY = Math.max(maxY, y + 1);
    }
  }
  if (maxX < 0) throw new Error(`Layer "${layer.name}" has no solid pixels`);
  return { minX, minY, maxX, maxY };
}

function roundUpToMultiple(value, multiple) {
  return Math.ceil(value / multiple) * multiple;
}

function distanceOutside(value, min, max) {
  if (value < min) return min - value;
  if (value >= max) return value - max + 1;
  return 0;
}

function cropWithFeather(layer, solid) {
  const left = solid.minX - FEATHER_MARGIN;
  const top = solid.minY - FEATHER_MARGIN;
  const width = roundUpToMultiple(solid.maxX - solid.minX + FEATHER_MARGIN * 2, DOWNSCALE);
  const height = roundUpToMultiple(solid.maxY - solid.minY + FEATHER_MARGIN * 2, DOWNSCALE);
  const rgba = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y++) {
    const sourceY = top + y;
    if (sourceY < 0 || sourceY >= layer.height) continue;
    for (let x = 0; x < width; x++) {
      const sourceX = left + x;
      if (sourceX < 0 || sourceX >= layer.width) continue;
      const source = (sourceY * layer.width + sourceX) * 4;
      const target = (y * width + x) * 4;
      const outside = Math.max(
        distanceOutside(sourceX, solid.minX, solid.maxX),
        distanceOutside(sourceY, solid.minY, solid.maxY)
      );
      const fade = Math.max(0, 1 - outside / FEATHER_MARGIN);
      layer.rgba.copy(rgba, target, source, source + 3);
      rgba[target + 3] = Math.round(layer.rgba[source + 3] * fade);
    }
  }
  return { rgba, width, height, left, top };
}

function downscale(image) {
  const width = image.width / DOWNSCALE;
  const height = image.height / DOWNSCALE;
  const rgba = Buffer.alloc(width * height * 4);
  const sampleCount = DOWNSCALE * DOWNSCALE;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sum = [0, 0, 0];
      let alphaSum = 0;
      for (let dy = 0; dy < DOWNSCALE; dy++) {
        for (let dx = 0; dx < DOWNSCALE; dx++) {
          const source = ((y * DOWNSCALE + dy) * image.width + x * DOWNSCALE + dx) * 4;
          const alpha = image.rgba[source + 3];
          for (let c = 0; c < 3; c++) sum[c] += image.rgba[source + c] * alpha;
          alphaSum += alpha;
        }
      }
      const target = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        rgba[target + c] = alphaSum > 0 ? Math.round(sum[c] / alphaSum) : 0;
      }
      rgba[target + 3] = Math.round(alphaSum / sampleCount);
    }
  }
  return { rgba, width, height };
}

function renderSprite(layers, spec) {
  const layer = layers.find((candidate) => candidate.name === spec.layer);
  if (!layer) throw new Error(`Layer "${spec.layer}" not found in the PSD`);
  const solid = findSolidBounds(layer);
  const cropped = cropWithFeather(layer, solid);
  const image = downscale(cropped);
  const shift = spec.anchorShiftUnits ?? { x: 0, y: 0 };
  const atlasPixelsPerUnit = PSD_PIXELS_PER_RIG_UNIT / DOWNSCALE;
  return {
    key: spec.key,
    ...image,
    anchorX: ((solid.minX + solid.maxX) / 2 - cropped.left) / DOWNSCALE + shift.x * atlasPixelsPerUnit,
    anchorY: ((solid.minY + solid.maxY) / 2 - cropped.top) / DOWNSCALE + shift.y * atlasPixelsPerUnit,
  };
}

function packOntoShelves(sprites) {
  const byHeight = [...sprites].sort((a, b) => b.height - a.height);
  let cursorX = ATLAS_PADDING;
  let shelfY = ATLAS_PADDING;
  let shelfHeight = 0;
  for (const sprite of byHeight) {
    if (cursorX + sprite.width + ATLAS_PADDING > ATLAS_WIDTH) {
      cursorX = ATLAS_PADDING;
      shelfY += shelfHeight + ATLAS_PADDING;
      shelfHeight = 0;
    }
    sprite.x = cursorX;
    sprite.y = shelfY;
    cursorX += sprite.width + ATLAS_PADDING;
    shelfHeight = Math.max(shelfHeight, sprite.height);
  }
  return shelfY + shelfHeight + ATLAS_PADDING;
}

function composeAtlas(sprites, atlasHeight) {
  const atlas = Buffer.alloc(ATLAS_WIDTH * atlasHeight * 4);
  for (const sprite of sprites) {
    for (let y = 0; y < sprite.height; y++) {
      const rowStart = y * sprite.width * 4;
      const target = ((sprite.y + y) * ATLAS_WIDTH + sprite.x) * 4;
      sprite.rgba.copy(atlas, target, rowStart, rowStart + sprite.width * 4);
    }
  }
  return atlas;
}

function formatMetadata(sprites) {
  const unitsPerPixel = DOWNSCALE / PSD_PIXELS_PER_RIG_UNIT;
  const rows = sprites.map(
    (sprite) =>
      `  ${sprite.key}: { x: ${sprite.x}, y: ${sprite.y}, w: ${sprite.width}, h: ${sprite.height}, ` +
      `anchorX: ${sprite.anchorX.toFixed(2)}, anchorY: ${sprite.anchorY.toFixed(2)} },`
  );
  return [
    "// Generated by scripts/build-critter-sprites.mjs from src/assets/critters.psd. Do not edit.",
    "",
    `export const CRITTER_ATLAS_UNITS_PER_PIXEL = ${unitsPerPixel.toFixed(6)};`,
    "",
    "export const CRITTER_ATLAS = {",
    ...rows,
    "} as const;",
    "",
    "export type CritterSpriteKey = keyof typeof CRITTER_ATLAS;",
    "",
  ].join("\n");
}

const layers = readPsdLayers(PSD_FILE);
const sprites = SPRITES.map((spec) => renderSprite(layers, spec));
const atlasHeight = packOntoShelves(sprites);
writeFileSync(ATLAS_FILE, encodePng(composeAtlas(sprites, atlasHeight), ATLAS_WIDTH, atlasHeight));
writeFileSync(METADATA_FILE, formatMetadata(sprites));
console.log(`Wrote ${sprites.length} sprites to a ${ATLAS_WIDTH}x${atlasHeight} atlas.`);
