# Lottie & Spline (Designer-Authored Motion / No-Code 3D)

## When to reach for this file
This is the cheapest path in Procedure step 2 — try it before GSAP, before R3F, before shaders.
If a designer already has an After Effects animation or a Spline scene, importing it is almost
always faster and lighter than hand-building the equivalent.

## Lottie (vector animation from After Effects)
```bash
npm install lottie-react
```
```tsx
"use client";
import Lottie from "lottie-react";
import animationData from "@/public/animations/success-check.json";
import { useReducedMotion } from "@/hooks/useReducedMotion"; // wraps the matchMedia query

export default function SuccessCheck() {
  const reduced = useReducedMotion();
  return (
    <Lottie
      animationData={animationData}
      loop={false}
      autoplay={!reduced}
      style={{ width: 120, height: 120 }}
    />
  );
}
```
If `reduced` is true, either skip `autoplay` and show the animation's last frame
(`initialSegment={[lastFrame, lastFrame]}`) or swap in a static PNG/SVG export of the end state.

### Lottie file size discipline
- Keep exported JSON under ~200KB; strip unused layers/expressions in After Effects before export
  (use the "Essential Graphics" minimal export, not a full project export).
- Lazy-load Lottie JSON with `next/dynamic` or a dynamic `import()` exactly like a 3D bundle —
  it's not large, but it's still render-blocking if inlined into the main chunk.

## Spline (no-code 3D authoring)
Two integration paths:

**A. Embed (fastest, heavier runtime):**
```tsx
import Spline from "@splinetool/react-spline";

export default function Hero3D() {
  return (
    <Spline
      scene="https://prod.spline.design/XXXXXXXXXXXXXXXXXX/scene.splinecode"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
```
Always wrap in the same dynamic-import + Suspense pattern as `references/threejs-r3f.md` — the
Spline runtime itself is a sizeable bundle.

**B. Export to React + Three.js (lighter, more control):** Spline can export a `.tsx` component
that uses the project's own Three.js/R3F installation directly instead of loading Spline's
runtime at all. Prefer this path when the scene is final and bundle size matters (e.g. a
marketing landing page's LCP budget).

## Decision rule
| Source material | Path |
|---|---|
| After Effects export exists | Lottie |
| Non-engineer designer needs to iterate on a 3D scene themselves | Spline embed |
| Scene is final, ship-ready, and bundle size matters | Spline → React/Three.js export |
| No existing asset, need custom logic/interactivity | React Three Fiber (`references/threejs-r3f.md`) |

## Common pitfalls
- Embedding a Spline scene used only as a decorative background with full interactivity enabled
  (pointer/orbit controls) — disable controls the brief doesn't ask for; they cost input-handling
  overhead for no benefit.
- Shipping a Lottie file exported at a much larger canvas size than it's ever displayed at —
  export at (or close to) the actual render size.
- Autoplaying a long, looping Lottie/Spline animation without ever pausing it off-screen; pause
  via `IntersectionObserver` when the element scrolls out of the viewport.
