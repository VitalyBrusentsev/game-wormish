import type { TeamId } from "../definitions";

export type CritterPalette = {
  arm: string;
  armLight: string;
  armFar: string;
  edge: string;
  ink: string;
  eyelid: string;
};

const PALETTES: Record<TeamId, CritterPalette> = {
  Blue: {
    arm: "#5fa8ee",
    armLight: "#a9d6ff",
    armFar: "#4189d8",
    edge: "#2c2f63",
    ink: "#14213f",
    eyelid: "#8fc4f5",
  },
  Red: {
    arm: "#f2555f",
    armLight: "#ff9a9a",
    armFar: "#d53b49",
    edge: "#70141f",
    ink: "#3f0d16",
    eyelid: "#f57f84",
  },
};

export const GRENADE_COLORS = {
  outline: "#1f2a10",
  light: "#9fb052",
  body: "#566829",
  shade: "#34401a",
  steel: "#8b949c",
} as const;

export const OUTLINE_WIDTH = 1.1;

export function critterPalette(team: TeamId): CritterPalette {
  return PALETTES[team];
}
