import { clamp } from "../definitions";
import type { CritterPalette } from "./critter-palette";
import { TAU, softOutline, type Ctx } from "./critter-paint";

const BLINK_PERIOD = 4.3;
const BLINK_DURATION = 0.14;
const EYE_OUTLINE_WIDTH = 0.8;
const PUPIL_COLOR = "#10162b";

type Eye = { x: number; y: number; r: number };

function drawOpenEye(ctx: Ctx, palette: CritterPalette, eye: Eye, lookX: number, lookY: number) {
  const white = ctx.createLinearGradient(0, eye.y - eye.r, 0, eye.y + eye.r);
  white.addColorStop(0, "#b9c6de");
  white.addColorStop(0.38, "#ffffff");
  white.addColorStop(0.7, "#ffffff");
  white.addColorStop(1, "#d6e1f3");
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, eye.r, 0, TAU);
  ctx.fillStyle = white;
  ctx.fill();
  softOutline(ctx, palette.ink, EYE_OUTLINE_WIDTH);

  const pupilR = eye.r * 0.52;
  const pupilX = eye.x + lookX * eye.r * 0.4;
  const pupilY = eye.y + lookY * eye.r * 0.33;
  ctx.beginPath();
  ctx.arc(pupilX, pupilY, pupilR, 0, TAU);
  ctx.fillStyle = PUPIL_COLOR;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(pupilX - pupilR * 0.34, pupilY - pupilR * 0.38, pupilR * 0.36, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(pupilX + pupilR * 0.38, pupilY + pupilR * 0.36, pupilR * 0.16, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawClosedEye(ctx: Ctx, palette: CritterPalette, eye: Eye) {
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, eye.r, 0, TAU);
  ctx.fillStyle = palette.eyelid;
  ctx.fill();
  softOutline(ctx, palette.ink, EYE_OUTLINE_WIDTH);

  ctx.beginPath();
  ctx.moveTo(eye.x - eye.r * 0.72, eye.y + eye.r * 0.1);
  ctx.quadraticCurveTo(eye.x, eye.y + eye.r * 0.62, eye.x + eye.r * 0.72, eye.y + eye.r * 0.1);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawSmile(ctx: Ctx, palette: CritterPalette, headRadius: number, age: number) {
  const mouthX = headRadius * 0.1;
  const mouthY = headRadius * 0.56;
  const halfWidth = headRadius * 0.4;
  const depth = headRadius * (0.3 + 0.14 * Math.sin(age * 2));
  ctx.beginPath();
  ctx.moveTo(mouthX - halfWidth, mouthY);
  ctx.quadraticCurveTo(mouthX, mouthY + depth, mouthX + halfWidth, mouthY);
  ctx.strokeStyle = palette.ink;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.05;
  ctx.lineCap = "round";
  ctx.stroke();
}

export function renderCritterFace(config: {
  ctx: Ctx;
  palette: CritterPalette;
  headRadius: number;
  lookAngle: number;
  facing: -1 | 1;
  age: number;
}) {
  const { ctx, palette, headRadius, lookAngle, facing, age } = config;
  const lookX = clamp(Math.cos(lookAngle) * facing, -1, 1);
  const lookY = clamp(Math.sin(lookAngle), -1, 1);
  const eyeR = Math.max(4.4, headRadius * 0.4);
  const eyeDx = headRadius * 0.52;
  const eyeY = -headRadius * 0.12;
  const blinking = age > 0 && age % BLINK_PERIOD < BLINK_DURATION;
  const eyes: Eye[] = [
    { x: -eyeDx, y: eyeY, r: eyeR * 0.95 },
    { x: eyeDx, y: eyeY, r: eyeR * 1.03 },
  ];

  ctx.save();
  for (const eye of eyes) {
    if (blinking) drawClosedEye(ctx, palette, eye);
    else drawOpenEye(ctx, palette, eye, lookX, lookY);
  }
  drawSmile(ctx, palette, headRadius, age);
  ctx.restore();
}
