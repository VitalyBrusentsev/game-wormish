import type { TeamId } from "../definitions";
import type { CritterRig, Vec2 } from "./critter-geometry";
import type { CritterSpriteKey } from "./critter-atlas";
import { renderCritterFace } from "./critter-face";
import { drawArm, drawHand, drawHeldGrenade } from "./critter-limbs";
import { critterPalette } from "./critter-palette";
import { resolveCritterPartOffsets, type CritterPartKey } from "./critter-part-offsets";
import { critterSpritesReady, drawCritterSprite } from "./critter-sprites";

export type CritterRenderConfig = {
  ctx: CanvasRenderingContext2D;
  rig: CritterRig;
  team: TeamId;
  facing: -1 | 1;
  lookAngle: number;
  age: number;
  partOffsets?: Partial<Record<"collar" | "helmet", Vec2>>;
  renderWeapon?: () => void;
};

const TAIL_TIP_SCALE = 0.82;

const TEAM_SPRITES: Record<
  TeamId,
  Record<"head" | "torso" | "tail1" | "tail2", CritterSpriteKey>
> = {
  Red: { head: "headRed", torso: "torsoRed", tail1: "tail1Red", tail2: "tail2Red" },
  Blue: { head: "headBlue", torso: "torsoBlue", tail1: "tail1Blue", tail2: "tail2Blue" },
};

export function renderCritter(config: CritterRenderConfig) {
  const { ctx, rig, team, facing, lookAngle, age, partOffsets, renderWeapon } = config;
  if (!critterSpritesReady()) return;

  const palette = critterPalette(team);
  const sprites = TEAM_SPRITES[team];
  const offsets = resolveCritterPartOffsets();

  const anchorOf = (center: Vec2, key: CritterPartKey, elastic?: Vec2): Vec2 => ({
    x: center.x + (elastic?.x ?? 0) + facing * offsets[key].x,
    y: center.y + (elastic?.y ?? 0) + offsets[key].y,
  });
  const drawPart = (anchor: Vec2, draw: () => void) => {
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.scale(facing, 1);
    draw();
    ctx.restore();
  };
  const drawSpritePart = (anchor: Vec2, key: CritterSpriteKey, scale = 1) =>
    drawPart(anchor, () => drawCritterSprite(ctx, key, scale));

  const farArm = rig.arms[facing > 0 ? "right" : "left"];
  const nearArm = rig.arms[facing > 0 ? "left" : "right"];

  drawArm(ctx, palette, farArm, "far");
  drawHand(ctx, palette, farArm.lower.b, "far");

  for (let i = rig.tail.length - 1; i >= 0; i--) {
    const center = rig.tail[i]!.center;
    if (i === 0) drawSpritePart(anchorOf(center, "tail1"), sprites.tail1);
    else drawSpritePart(anchorOf(center, "tail2"), sprites.tail2, i > 1 ? TAIL_TIP_SCALE : 1);
  }
  drawSpritePart(anchorOf(rig.body.center, "torso"), sprites.torso);
  drawSpritePart(anchorOf(rig.body.center, "belt1"), "belt");

  drawArm(ctx, palette, nearArm, "near");
  drawHand(ctx, palette, nearArm.lower.b, "near");

  drawSpritePart(anchorOf(rig.body.center, "collar", partOffsets?.collar), "collar");
  drawPart(anchorOf(rig.head.center, "head"), () => {
    drawCritterSprite(ctx, sprites.head);
    ctx.translate(offsets.face.x, offsets.face.y);
    renderCritterFace({ ctx, palette, headRadius: rig.head.r, lookAngle, facing, age });
  });
  drawSpritePart(anchorOf(rig.head.center, "helmet", partOffsets?.helmet), "helmet");

  renderWeapon?.();
  if (rig.grenade) drawHeldGrenade(ctx, rig.grenade.center, rig.grenade.r);
}
