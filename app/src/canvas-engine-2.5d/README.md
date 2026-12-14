## Canvas Engine 2.5D

This is the first version of my canvas engine: a Canvas2D engine for 2.5D scenes, and it runs Butterfly Effect today. The next version, built on WebGPU with WebGL2 as a fallback, is here: [Canvas Engine | WebGPU & WebGL](https://github.com/EfeOzalpp/canvas-engine/tree/main/react/src).

This folder owns the React host for mounting canvas instances, authored scene profiles selected by host id, placement composition, and the runtime that turns scene items into layered canvas draw calls.

<br>

### Notable Features

- Resolves scene profiles from lookup keys: `start`, `questionnaire`, `city`, `spotlight`, and `onboarding` (the visual editor).
- Restyles one shared scene with presets (`temperate`, `desert`, `winter`), each in light and dark mode.
- Converts authored placement rules into runtime `EngineFieldItem[]`.
- Draws backgrounds, atmosphere, foliage, particles, lights, shapes, and depth overlays through explicit render passes.
- Coordinates active canvas instances through one shared `requestAnimationFrame` scheduler.
- Powers the visual editor's live preview, where saved notation (placements, backgrounds, particles, haze, foliage) overrides the authored rules.
- Exposes shape drawers that `graph-runtime` reuses for offscreen sprite texture generation.

<br>

### Architecture
| | |
| :--- | :--- |
| **Engine Host** | React boundary that selects a host definition, starts/stops runtime, sends live inputs, and wires shape pointer callbacks |
| **Editor Runtime** | The visual editor's preview: mounts the engine without `EngineHost` and passes the editor's device, grid, preset, and notation overrides |
| **Host Definitions** | Mount ids, scene keys, DPR policy, FPS caps, canvas bounds, z-index, and cross-canvas stop behavior |
| **Hooks** | `useCanvasEngine` and `useSceneField` connect React to the runtime; viewport, logical size, and pointer-hit helpers |
| **Scene Rules** | Authored profiles for padding, placement rules, backgrounds, fog, foliage, ambient particles, presets, and render-cache policy |
| **Validation** | Checks each resolved scene profile before the runtime uses it |
| **Scene Logic** | Resolves runtime placements and authored light sources, then composes field items for the renderer |
| **Grid Layout** | Perspective grid metrics, occupancy, forbidden cells, row sizing, and viewport-coordinate helpers |
| **Runtime Engine** | Canvas lifecycle, resize handling, mutable controls, field/style/input state, scheduler registration, and cleanup |
| **Render Passes** | Layered draw path for background, atmosphere, foliage, particles, lighting, shapes, and depth |
| **Shape Adapter** | Registry boundary that maps field item shape names to authored Canvas2D draw functions |
| **Modifiers** | Reusable helpers for transforms, color, particles, lighting, projection, appear/select/hover effects |
| **Shared** | Device breakpoints, canvas and geometry helpers, hashing, and math |

<br>

### Flow

```txt
EngineHost                          EditorRuntimePreview (visual editor)
  -> HOST_DEFS[id]                    -> HOST_DEFS[EDITOR_HOST_ID]
  -> useCanvasEngine()                -> useCanvasEngine()
  -> useSceneField()                  -> useSceneField() + editor overrides

useCanvasEngine()
  -> startCanvasEngine()
  -> shared frame scheduler

useSceneField()
  -> scene-rules profile
  -> scene-logic placement composition
  -> EngineControls.setSceneProfile / setFieldItems / setFieldStyle

runtime/engine/loop.ts
  -> render passes
```

<br>

### Architectural Drift

This subsystem still carries some architectural drift from the limitations of the initial iteration:

- `runtime/engine/loop.ts` knows too much. It coordinates layout, cache state, render-pass sequencing, interaction effects, and shape dispatch in one hot frame path.
- `runtime/` mixes engine lifecycle/control code with detailed renderer implementation, so orchestration and drawing policy aren't as separated as they could be.
- `shapes/` mixes authored shape identity with Canvas2D-specific draw behavior. A stricter split between declarative shape definitions and renderer-specific drawers would make reuse easier.

The current structure keeps React/app state away from the Canvas2D hot path, but future work would move more rendering policy out of the main loop and make shape definitions less coupled to the Canvas2D renderer.

<br>

### Navigation

- [EngineHost.tsx](EngineHost.tsx)
- [Editor Runtime](editor-runtime)
- [Host Definitions](multi-canvas-setup)
- [Hooks](hooks)
- [Scene Rules](scene-rules)
- [Validation](validation)
- [Scene Logic](scene-logic)
- [Grid Layout](grid-layout)
- [Runtime Engine](runtime)
- [Render Passes](runtime/render/passes)
- [Shapes](shapes)
- [Modifiers](modifiers)
- [Shared](shared)
