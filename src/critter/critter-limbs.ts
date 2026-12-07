import type { SegmentRig, Vec2 } from "./critter-geometry";
import { GRENADE_COLORS, OUTLINE_WIDTH, type CritterPalette } from "./critter-palette";
import { TAU, softOutline, type Ctx } from "./critter-paint";

const ARM_WIDTH = 4.2;
const HAND_RADIUS = 3;
const LIMB_OUTLINE_WIDTH = 0.85;

type ArmRig = { upper: SegmentRig; lower: SegmentRig };
export type LimbDepth = "near" | "far";

function limbColors(palette: CritterPalette, depth: LimbDepth) {
  return depth === "near"
    ? { fill: palette.arm, light: palette.armLight }
    : { fill: palette.armFar, light: palette.arm };
}

function traceArm(ctx: Ctx, arm: ArmRig) {
  ctx.beginPath();
  ctx.moveTo(arm.upper.a.x, arm.upper.a.y);
  ctx.lineTo(arm.upper.b.x, arm.upper.b.y);
  ctx.lineTo(arm.lower.b.x, arm.lower.b.y);
}

export function drawArm(ctx: Ctx, palette: CritterPalette, arm: ArmRig, depth: LimbDepth) {
  const colors = limbColors(palette, depth);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  traceArm(ctx, arm);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = ARM_WIDTH + LIMB_OUTLINE_WIDTH * 2;
  ctx.stroke();
  ctx.strokeStyle = colors.fill;
  ctx.lineWidth = ARM_WIDTH;
  ctx.stroke();

  ctx.translate(0, -ARM_WIDTH * 0.2);
  traceArm(ctx, arm);
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = colors.light;
  ctx.lineWidth = ARM_WIDTH * 0.28;
  ctx.stroke();
  ctx.restore();
}

export function drawHand(ctx: Ctx, palette: CritterPalette, hand: Vec2, depth: LimbDepth) {
  const colors = limbColors(palette, depth);
  const fill = ctx.createRadialGradient(
    hand.x - HAND_RADIUS * 0.3,
    hand.y - HAND_RADIUS * 0.4,
    HAND_RADIUS * 0.1,
    hand.x,
    hand.y,
    HAND_RADIUS * 1.25
  );
  fill.addColorStop(0, colors.light);
  fill.addColorStop(1, colors.fill);

  ctx.beginPath();
  ctx.arc(hand.x, hand.y, HAND_RADIUS, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = LIMB_OUTLINE_WIDTH;
  ctx.stroke();
}

export function drawHeldGrenade(ctx: Ctx, center: Vec2, radius: number) {
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(-0.35);
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.roundRect(-radius * 0.34, -radius * 1.5, radius * 0.68, radius * 0.7, radius * 0.12);
  ctx.fillStyle = GRENADE_COLORS.steel;
  ctx.fill();
  ctx.strokeStyle = GRENADE_COLORS.outline;
  ctx.lineWidth = OUTLINE_WIDTH * 0.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-radius * 0.3, -radius * 1.42);
  ctx.quadraticCurveTo(radius * 1.05, -radius * 1.5, radius * 1.02, -radius * 0.2);
  ctx.strokeStyle = GRENADE_COLORS.outline;
  ctx.lineWidth = radius * 0.34;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = GRENADE_COLORS.steel;
  ctx.lineWidth = radius * 0.16;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.94, radius, 0, 0, TAU);
  const body = ctx.createRadialGradient(
    -radius * 0.35,
    -radius * 0.4,
    radius * 0.08,
    0,
    0,
    radius * 1.15
  );
  body.addColorStop(0, GRENADE_COLORS.light);
  body.addColorStop(0.5, GRENADE_COLORS.body);
  body.addColorStop(1, GRENADE_COLORS.shade);
  ctx.fillStyle = body;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = GRENADE_COLORS.outline;
  ctx.lineWidth = radius * 0.1;
  ctx.beginPath();
  for (const band of [-0.4, 0.05, 0.5]) {
    ctx.moveTo(-radius, radius * band);
    ctx.quadraticCurveTo(0, radius * (band + 0.22), radius, radius * band);
  }
  for (const column of [-0.36, 0.36]) {
    ctx.moveTo(radius * column, -radius);
    ctx.quadraticCurveTo(radius * column * 1.35, 0, radius * column, radius);
  }
  ctx.moveTo(0, -radius);
  ctx.lineTo(0, radius);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.94, radius, 0, 0, TAU);
  softOutline(ctx, GRENADE_COLORS.outline);

  ctx.beginPath();
  ctx.ellipse(-radius * 0.34, -radius * 0.42, radius * 0.26, radius * 0.16, -0.6, 0, TAU);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fill();
  ctx.restore();
}
