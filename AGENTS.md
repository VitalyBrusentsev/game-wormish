# Wormish

Wormish is a turn-based web game where players control squads of creatures. It uses TypeScript, Vite, and HTML/CSS. Cloudflare endpoints handle room discovery and signaling for peer-to-peer play over WebRTC.

## Verification

Always run `npm run typecheck` and `npm run test:run` after changes.

Keep Vitest tests deterministic, especially for physics and timing. Place them in `src/__tests__/` or alongside the code they cover.

For browser testing, run `npm run dev`. Use a dedicated Chrome profile for Chrome MCP. See the [browser setup](README.md#browser-testing-chrome-remote-debugging) and [debug API](DebugApi.md).

## Code and architecture

- Use descriptive names and focused functions. Fix type errors at their source and avoid `any`.
- [Game](src/game.ts) coordinates input, physics, and rendering in the frame loop. Keep turn state, charge timing, and weapon selection in [GameState](src/game-state.ts).
- Keep entity behavior in [entity classes](src/entities/), UI state and overlays in [src/ui/](src/ui/), and AI logic in [src/ai/](src/ai/).
- Pass state into [rendering helpers](src/rendering/) without mutating it. Keep DOM access in `Game`.
- Emit [game events](src/events/game-events.ts) from the simulation for UI and sound subscribers. Clean up subscriptions on disposal with `unsubscribe()` or an `AbortSignal`.

## Design references

[Camera](camera.md) · [Sound](sound.md) · [AI](GameAI.md) · [Room registry](cloudflare/registry-api-spec.md) · [WebRTC](NetworkDesign.md)
