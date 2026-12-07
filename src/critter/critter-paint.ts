import { OUTLINE_WIDTH } from "./critter-palette";

export const TAU = Math.PI * 2;

export type Ctx = CanvasRenderingContext2D;

export function softOutline(ctx: Ctx, color: string, width = OUTLINE_WIDTH) {
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.globalAlpha = alpha * 0.13;
  ctx.lineWidth = width * 2.2;
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.78;
  ctx.lineWidth = width * 0.72;
  ctx.stroke();
  ctx.globalAlpha = alpha;
}
