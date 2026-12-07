import {
  CRITTER_ATLAS,
  CRITTER_ATLAS_UNITS_PER_PIXEL,
  type CritterSpriteKey,
} from "./critter-atlas";

const ATLAS_URL = new URL("../assets/critters.png", import.meta.url).href;

let atlas: HTMLImageElement | null = null;

function loadedAtlas(): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!atlas) {
    atlas = new Image();
    atlas.src = ATLAS_URL;
  }
  return atlas.complete && atlas.naturalWidth > 0 ? atlas : null;
}

export function critterSpritesReady(): boolean {
  return loadedAtlas() !== null;
}

export function drawCritterSprite(
  ctx: CanvasRenderingContext2D,
  key: CritterSpriteKey,
  scale = 1
) {
  const image = loadedAtlas();
  if (!image) return;
  const sprite = CRITTER_ATLAS[key];
  const unitsPerPixel = CRITTER_ATLAS_UNITS_PER_PIXEL * scale;
  ctx.drawImage(
    image,
    sprite.x,
    sprite.y,
    sprite.w,
    sprite.h,
    -sprite.anchorX * unitsPerPixel,
    -sprite.anchorY * unitsPerPixel,
    sprite.w * unitsPerPixel,
    sprite.h * unitsPerPixel
  );
}
