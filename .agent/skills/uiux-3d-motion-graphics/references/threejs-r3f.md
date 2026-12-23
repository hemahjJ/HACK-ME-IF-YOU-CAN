# Three.js / React Three Fiber (R3F)

## When to reach for this file
Only after Procedure step 2 has ruled out Lottie, Framer Motion, and plain GSAP. R3F is for true
3D depth: product viewers, hero scenes, configurators, data-driven 3D.

## Setup
```bash
npm install three @react-three/fiber @react-three/drei
```

```tsx
// components/Scene.tsx
"use client";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Preload } from "@react-three/drei";
import { Suspense, lazy } from "react";

const Model = lazy(() => import("./Model"));

export default function Scene() {
  return (
    <Canvas
      dpr={[1, 2]}               // cap pixel ratio at 2x — see Procedure step 1
      camera={{ position: [0, 1.2, 4], fov: 40 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Suspense fallback={null}>
        <Environment preset="city" />
        <Model />
        <Preload all />
      </Suspense>
      <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2} />
    </Canvas>
  );
}
```

Load the whole `<Scene>` behind `next/dynamic` (or `React.lazy`) with `ssr: false` so the 3D
bundle never ships in the initial page load:

```tsx
const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => <Poster /> });
```

## Scene graph conventions
- One root `<group>` per logical object; name groups for `references/gsap-scrolltrigger.md`
  timeline targeting (`<group name="hero-product">`).
- Keep materials shared via `useMemo` or `drei`'s caching helpers — never create a new
  `MeshStandardMaterial` per frame or per instance when one shared material will do.
- Prefer `InstancedMesh` for repeated geometry (particles, crowds, grids of the same object)
  instead of mounting N separate meshes.

## Loading glTF models
```tsx
import { useGLTF } from "@react-three/drei";

function Model() {
  const { scene } = useGLTF("/models/product.glb"); // Draco-compressed, see blender-gltf-pipeline.md
  return <primitive object={scene} />;
}
useGLTF.preload("/models/product.glb");
```

## Disposal (mandatory — Validation checklist)
`drei`'s `useGLTF` cache usually handles disposal, but any manually created geometry/material
must be disposed explicitly:

```tsx
useEffect(() => {
  return () => {
    geometry.dispose();
    material.dispose();
    texture?.dispose();
  };
}, [geometry, material, texture]);
```

## Performance instrumentation
```bash
npm install r3f-perf
```
```tsx
import { Perf } from "r3f-perf";
// inside <Canvas>, dev-only:
{process.env.NODE_ENV === "development" && <Perf position="top-left" />}
```
Record draw calls, triangles, and frame time (ms) before and after every change — this is the
exact number pair that goes in the handoff's Validation section.

## Common pitfalls
- Forgetting `dpr={[1, 2]}` lets the canvas render at the device's native pixel ratio (3x on many
  phones) — the single most common cause of blowing the frame budget.
- Re-creating the `<Canvas>` on every parent re-render tears down and rebuilds the whole WebGL
  context. Keep `<Canvas>` as high and as stable in the tree as possible.
- `OrbitControls` with no damping config feels laggy on touch — set `enableDamping` and a
  `dampingFactor` around `0.05`.
