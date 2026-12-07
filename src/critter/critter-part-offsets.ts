export type CritterPartOffset = { x: number; y: number };

export type CritterPartKey =
  | "tail2"
  | "tail1"
  | "torso"
  | "belt1"
  | "collar"
  | "head"
  | "helmet"
  | "face";

const DEFAULT_PART_OFFSETS: Record<CritterPartKey, CritterPartOffset> = {
  tail2: { x: 0, y: 3 },
  tail1: { x: 0, y: 2 },
  torso: { x: 0, y: 0 },
  belt1: { x: -2, y: 6 },
  collar: { x: 0, y: -4 },
  head: { x: 1, y: -8 },
  helmet: { x: 0, y: -17 },
  face: { x: 2, y: -4 },
};
const PART_KEYS = Object.keys(DEFAULT_PART_OFFSETS) as CritterPartKey[];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeOffset(value: unknown): CritterPartOffset | null {
  if (!isObject(value)) return null;
  const x = value["x"];
  const y = value["y"];
  if (typeof x !== "number" || !Number.isFinite(x)) return null;
  if (typeof y !== "number" || !Number.isFinite(y)) return null;
  return { x, y };
}

function cloneDefaultOffsets(): Record<CritterPartKey, CritterPartOffset> {
  const offsets = {} as Record<CritterPartKey, CritterPartOffset>;
  for (const key of PART_KEYS) offsets[key] = { ...DEFAULT_PART_OFFSETS[key] };
  return offsets;
}

export function resolveCritterPartOffsets(): Record<CritterPartKey, CritterPartOffset> {
  if (typeof window === "undefined") return DEFAULT_PART_OFFSETS;

  const existing = window.spriteOffsets;
  if (isObject(existing)) {
    for (const key of PART_KEYS) {
      existing[key] = normalizeOffset(existing[key]) ?? { ...DEFAULT_PART_OFFSETS[key] };
    }
    return existing as Record<CritterPartKey, CritterPartOffset>;
  }

  const offsets = cloneDefaultOffsets();
  window.spriteOffsets = offsets;
  return offsets;
}
