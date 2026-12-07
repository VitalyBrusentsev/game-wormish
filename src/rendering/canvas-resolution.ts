const MAX_PIXEL_RATIO = 2;

type CanvasSurface = Pick<HTMLCanvasElement, "width" | "height">;
type CanvasBounds = {
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
};

const pixelRatios = new WeakMap<CanvasSurface, number>();

export function resolveDevicePixelRatio(): number {
  if (typeof window === "undefined") return 1;
  const ratio = window.devicePixelRatio;
  if (!Number.isFinite(ratio) || ratio <= 0) return 1;
  return Math.min(MAX_PIXEL_RATIO, Math.max(1, ratio));
}

export function setCanvasLogicalSize(
  canvas: CanvasSurface,
  width: number,
  height: number,
  pixelRatio = resolveDevicePixelRatio()
) {
  canvas.width = Math.max(1, Math.round(width * pixelRatio));
  canvas.height = Math.max(1, Math.round(height * pixelRatio));
  pixelRatios.set(canvas, pixelRatio);
}

export function getCanvasPixelRatio(canvas: CanvasSurface): number {
  return pixelRatios.get(canvas) ?? 1;
}

export function getCanvasLogicalSize(canvas: CanvasSurface) {
  const pixelRatio = getCanvasPixelRatio(canvas);
  return { width: canvas.width / pixelRatio, height: canvas.height / pixelRatio };
}

export function clientToCanvasPoint(
  canvas: CanvasSurface & CanvasBounds,
  clientX: number,
  clientY: number
) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const size = getCanvasLogicalSize(canvas);
  return {
    x: (clientX - rect.left) * (size.width / rect.width),
    y: (clientY - rect.top) * (size.height / rect.height),
  };
}
