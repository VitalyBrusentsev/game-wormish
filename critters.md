# Critters (Wormish) — Rendering, Weapons, IK, Collision

This document captures the current “critter” (worm) graphics model and the key design decisions behind it.

## Scalable Rendering Model

- Body parts and gear are sprites rendered straight from the layered artwork in `src/assets/critters.psd`. `npm run build:critters` (`scripts/build-critter-sprites.mjs`) reads the PSD layers, crops and feathers each part, downsamples 2x and writes the atlas `src/assets/critters.png` plus its metadata `src/critter/critter-atlas.ts`. Nothing is cut or pixel-adjusted by hand; re-run the script after editing the PSD.
- The atlas holds about 4.1 px per rig unit (the PSD is 8.2 px per unit), roughly 4x the old 38x32 sheet, which covers the game canvas at device pixel ratio 2.
- The game canvas backing store is sized in device pixels (capped at 2x) by `src/rendering/canvas-resolution.ts`; all game code keeps working in logical (CSS) pixels.
- Arms, hands, the face and the held grenade are drawn as vector shapes so they can follow IK, aim and blink.
- Base geometry (arms, weapons, collision shapes) is derived from a single base size `r` (the worm radius, `WORLD.wormRadius`) via `CRITTER` constants in `src/definitions.ts`.
- Draw order (back to front): far arm + hand → tail segments → torso → belt → near arm + hand → collar → head → face → helmet → weapon sprite or grenade.
- Each sprite is anchored on the centre of its solid pixels and placed at its rig part plus the part offset, the same placement the old sheet used.
- Facing is a simple `-1 | 1` flip (left/right) and drives pose mirroring and tail curvature.

Implementation entry points:
- Geometry is computed via `computeCritterRig()` in `src/critter/critter-geometry.ts`.
- `renderCritter()` in `src/critter/critter-renderer.ts` owns the draw order; `critter-sprites.ts` draws atlas sprites, `critter-limbs.ts` and `critter-face.ts` draw the vector parts.
- `Worm.render()` in `src/entities/worm.ts` poses the rig (elastic offsets, recoil, salute) and calls `renderCritter()`; HUD portraits reuse the same renderer.
- Part offsets can be tweaked live via `window.spriteOffsets` (keys: `"tail2" | "tail1" | "torso" | "belt1" | "collar" | "head" | "helmet" | "face"`); defaults are in `src/critter/critter-part-offsets.ts`.
- `critter-preview.html` (dev server only) shows every team/facing/weapon pose at an adjustable scale, e.g. `/critter-preview.html?scale=9&only=0,11,14`.

## Weapon Implementation Model (Temporary Line Weapons)

- Weapons are currently rendered as a **single line segment** from a computed root to a computed muzzle.
- Each weapon has a **visual spec** (length + grip positions) in `resolveWeaponVisualSpec()`:
  - Uzi: one-handed grip (single grip target).
  - Rifle/Bazooka: two-handed grips (main + support).
  - Hand grenade: special-case “baseball lob” pose (see below).
- The weapon root is intentionally **offset forward** but stays collinear with the aim axis.
- These lines are intended as placeholders and will be replaced by sprites later without changing the pose model.

Implementation entry points:
- Weapon line rig via `computeWeaponRig()` in `src/critter/critter-geometry.ts`.
- Active worm renders the weapon not only in `aim`, but also `projectile` and `post` phases (`src/game.ts`).

## Limbs and IK (Arms)

- Each arm is a 2-segment chain (upper + lower) solved using simple analytic 2-bone IK every frame.
- Targets:
  - Most weapons use grip points along the weapon line.
  - Uzi uses one hand on the weapon and keeps the off-hand in an “idle” pose.
- Elbow bend direction is kept consistent (stable silhouette) via a preferred elbow direction vector.
- Draw order is interleaved with the body for readability: far arm → tail/torso/belt → near arm → collar/head/helmet → weapon.

Implementation entry point:
- Arm segment positions are produced by `computeCritterRig()` in `src/critter/critter-geometry.ts` and rendered in `src/entities/worm.ts`.

## Hand Grenade Pose

- Hand grenade uses a distinct pose:
  - Grenade hold point is fixed relative to facing (a constant “back + up” position).
  - The grenade is always held/thrown by the near arm.
- Projectile spawn and trajectory prediction originate from the grenade hold point (not from the weapon muzzle).

Implementation entry points:
- Grenade pose + hold position is exposed as `rig.grenade` from `computeCritterRig()`.
- Spawn/prediction uses `rig.grenade.center` in `src/game/weapon-system.ts`.

## Collision Model (Projectile ↔ Critter)

Projectile collision uses a small set of simple shapes derived from the same rig used for rendering:

- **Torso**: 1 axis-aligned rectangle (AABB), scaled/shifted to better match the drawn silhouette.
- **Head + tail**: circles (head circle + 2 tail segment circles), with part offsets applied.
- **Arms**: intentionally excluded (negligible for gameplay readability and performance).

Implementation entry point:
- Hit test function `critterHitTestCircle()` in `src/game/critter-hit-test.ts`.
- Covered by unit tests in `src/__tests__/critter-hit-test.test.ts`.
