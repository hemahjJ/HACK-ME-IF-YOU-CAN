# GSAP + ScrollTrigger (Timeline & Scroll Motion)

## When to reach for this file
Second-cheapest tool in the Procedure step 2 hierarchy, after Lottie/Framer Motion. Use for
scroll-driven cinematic sequences, pinned sections, and camera/object paths that don't need a
full 3D engine on their own (it can also drive an R3F scene's camera — see the Bridging section).

## Setup
```bash
npm install gsap
```
```tsx
"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

export default function ScrollStory() {
  const scope = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scope.current,
          start: "top top",
          end: "+=200%",
          scrub: 1,
          pin: true,
        },
      });
      tl.to(".panel-1", { opacity: 0, xPercent: -20 })
        .to(".panel-2", { opacity: 1, xPercent: 0 }, "<");
    }, scope);

    return () => ctx.revert(); // mandatory cleanup — kills tweens + ScrollTriggers on unmount
  }, []);

  return <div ref={scope}>{/* panels */}</div>;
}
```

## Reduced-motion branch (mandatory)
```tsx
useEffect(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    gsap.set(".panel-2", { opacity: 1, xPercent: 0 }); // jump to end state, no scrub animation
    return;
  }
  // ...full ScrollTrigger timeline as above
}, []);
```

## Bridging GSAP to an R3F scene
Drive a Three.js camera or object with GSAP instead of re-implementing easing in `useFrame`:
```tsx
gsap.to(cameraRef.current.position, {
  z: 2, duration: 1.2, ease: "power2.inOut",
  scrollTrigger: { trigger: "#scene-section", scrub: true },
});
```
Keep the GSAP tween target as a plain object/ref, not React state, so it doesn't trigger
re-renders per frame (same rule as shader uniforms in `references/shaders-glsl.md`).

## Cleanup discipline
- Always wrap GSAP code in `gsap.context()` scoped to the component and call `ctx.revert()` in
  the effect's cleanup — without it, ScrollTriggers from unmounted components keep firing and
  leak memory on route changes (common in Next.js App Router navigations).
- Call `ScrollTrigger.refresh()` after any layout-shifting async content (images, fonts) finishes
  loading, or trigger positions will be calculated against the wrong document height.

## Common pitfalls
- Animating `top`/`left`/`width` instead of `transform`/`opacity` inside a scrubbed timeline —
  causes layout thrashing exactly as warned against in `uiux-interaction-motion`.
- Pinning a section without an explicit `end` value lets the pin run indefinitely on short pages.
- Nesting `scrub: true` timelines inside a parent that also animates scroll position (e.g. a
  smooth-scroll library) — the two fight for control of scroll position; pick one.
