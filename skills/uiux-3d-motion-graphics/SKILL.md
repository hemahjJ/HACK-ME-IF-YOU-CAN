---
name: uiux-3d-motion-graphics
description: Build and optimize 3D scenes, WebGL/GLSL shaders, and cinematic motion with Three.js, React Three Fiber, GSAP, Framer Motion, Lottie, Spline, and Blender-to-glTF pipelines. Trigger for 3D hero sections, product configurators, particle systems, scroll animation, shader backgrounds, or Lottie imports, even if 3D or motion graphics is not named. Enforces performance budgets and prefers-reduced-motion fallbacks.
metadata:
  category: uiux
  priority: P2
  layer: build
  version: 0.1.0
  reads_from: core-repo-discovery, uiux-visual-design
  risk_max: MEDIUM
---

# UI/UX 3D & Motion Graphics

## Purpose
Own every request where depth, light, shaders, or motion-as-narrative is the point: 3D hero
scenes, product configurators, particle systems, scroll-driven cinematic sequences, shader
backgrounds, and designer-authored vector motion (Lottie/Spline). Pick the cheapest tool that
satisfies the brief and ship it inside a measured performance and accessibility budget.

## When NOT to use
- Simple button/toast/accordion micro-interactions stay with `uiux-interaction-motion`.
- Static layout, typography, and color tokens stay with `uiux-visual-design`.
- Do not reach for a 3D engine when CSS or Lottie already satisfies the brief (see Procedure, step 2).

## Inputs
- `.agent/context/project-context.json` (device/browser support matrix, stack).
- Existing frontend component files (`.tsx`, `.vue`, `.css`) and any `.glb`, `.gltf`, `.blend`, or
  Lottie JSON assets already in the repo.
- If the context file is missing, say so and run `core-repo-discovery` first.

## Procedure
1. **Discover render budget.** Read the device/browser support matrix from the context file; if
   unknown, assume mid-tier mobile and target 60fps at 1x DPR with a pixel-ratio cap of 2.
2. **Pick the minimum-fidelity tool.** Prefer Lottie/Framer Motion > GSAP > React Three Fiber >
   raw WebGL, in that order, unless the brief explicitly needs true 3D depth or custom shader
   surfaces. See `references/gsap-scrolltrigger.md` and `references/lottie-spline.md` for the
   lighter-weight paths before reaching for `references/threejs-r3f.md`.
3. **Compress and lazy-load 3D assets.** Export glTF/GLB through Draco or Meshopt compression,
   textures as KTX2/Basis, and load the 3D bundle behind a dynamic import so it never sits in the
   critical render path. Full pipeline in `references/blender-gltf-pipeline.md`.
4. **Write shaders only when a surface effect can't be faked cheaper.** GLSL via Three.js
   `ShaderMaterial`; see `references/shaders-glsl.md` for safe patterns and common pitfalls.
5. **Respect motion preference.** Every animation ships a static or reduced variant behind
   `@media (prefers-reduced-motion: reduce)` — non-negotiable, same tier as accessibility checks
   elsewhere in the registry.
6. **Instrument before shipping.** Measure draw calls, triangle count, and frame time (e.g. with
   `r3f-perf`) before and after any change, mirroring the mandatory before/after rule used by
   `perf-engineering`.
7. **Dispose on unmount.** Explicitly dispose geometries, materials, and textures when a 3D
   component unmounts to prevent WebGL context leaks.

## Validation
- Minimum-fidelity tool choice is justified in the handoff (why not a lighter tool).
- `prefers-reduced-motion: reduce` branch exists for every animated/3D component.
- Draw calls, triangle count, and frame time are recorded both before and after the change.
- No WebGL context leak: geometries/materials/textures are disposed on unmount.
- 3D asset bundle loads via dynamic import, never blocking the initial page bundle.

## Failure handling
- If frame time regresses past budget, drop fidelity in this order: shader complexity → particle
  count → texture resolution → geometry detail, re-measure after each step.
- If a WebGL context is lost on a low-end device, fall back to a static poster image or the
  Lottie/CSS equivalent rather than retrying indefinitely.
- After 2 remediation cycles without hitting budget, report the exact blocker (measured numbers,
  device floor, what was tried) instead of shipping an unmeasured scene.

## Approval touchpoints
- Refer to `references/approval-levels.md`.
- `LOW`: Lottie/Framer Motion/CSS-only motion work.
- `MEDIUM`: adding a new 3D dependency (Three.js/R3F), new binary assets (`.glb`/`.gltf`), or a
  custom shader — log the reason and mention it in the summary.

## Output
- Handoff file in `.agent/context/handoffs/NN-uiux-3d-motion-graphics.md` per
  `references/output-contract.md`, including the before/after performance numbers.
- Suggest `testing-e2e-browser` next for visual regression and `frontend-accessibility` for a
  motion-preference check.

## References index
- `references/threejs-r3f.md`: Three.js / React Three Fiber scene setup, scene graph patterns.
- `references/shaders-glsl.md`: GLSL ShaderMaterial patterns and common pitfalls.
- `references/gsap-scrolltrigger.md`: GSAP timelines and ScrollTrigger-driven sequences.
- `references/lottie-spline.md`: Lottie (lottie-react) and Spline embed/export patterns.
- `references/blender-gltf-pipeline.md`: Blender export settings, Draco/Meshopt, KTX2 textures.
- `references/context-contract.md`: Schema for project context.
- `references/output-contract.md`: Standard handoff output structure.
- `references/approval-levels.md`: Operational risk levels.
- `references/untrusted-content.md`: Untrusted content handling rules.
