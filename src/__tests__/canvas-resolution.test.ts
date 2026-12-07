import { describe, expect, it } from "vitest";
import {
  clientToCanvasPoint,
  getCanvasLogicalSize,
  getCanvasPixelRatio,
  setCanvasLogicalSize,
} from "../rendering/canvas-resolution";

function createCanvas(bounds: { left: number; top: number; width: number; height: number }) {
  return { width: 0, height: 0, getBoundingClientRect: () => bounds };
}

describe("canvas resolution", () => {
  it("sizes the backing store in device pixels and keeps the logical size", () => {
    const canvas = createCanvas({ left: 0, top: 0, width: 1024, height: 768 });
    setCanvasLogicalSize(canvas, 1024, 768, 1.75);

    expect(canvas.width).toBe(1792);
    expect(canvas.height).toBe(1344);
    expect(getCanvasPixelRatio(canvas)).toBe(1.75);
    expect(getCanvasLogicalSize(canvas)).toEqual({ width: 1024, height: 768 });
  });

  it("treats unregistered canvases as 1:1", () => {
    const canvas = createCanvas({ left: 0, top: 0, width: 300, height: 150 });
    canvas.width = 300;
    canvas.height = 150;

    expect(getCanvasPixelRatio(canvas)).toBe(1);
    expect(getCanvasLogicalSize(canvas)).toEqual({ width: 300, height: 150 });
  });

  it("maps client coordinates to logical pixels regardless of pixel ratio", () => {
    const canvas = createCanvas({ left: 10, top: 20, width: 800, height: 600 });
    setCanvasLogicalSize(canvas, 800, 600, 2);

    expect(clientToCanvasPoint(canvas, 410, 320)).toEqual({ x: 400, y: 300 });
  });

  it("returns null when the canvas has no layout box", () => {
    const canvas = createCanvas({ left: 0, top: 0, width: 0, height: 0 });
    setCanvasLogicalSize(canvas, 800, 600, 2);

    expect(clientToCanvasPoint(canvas, 5, 5)).toBeNull();
  });
});
