# GLSL Shaders (Three.js ShaderMaterial)

## When to reach for this file
Only when a surface effect genuinely cannot be faked with a texture, a gradient, or a cheaper
built-in material (Procedure step 4). Shaders are the most expensive and hardest-to-debug tool
in this skill — use them deliberately.

## Minimal ShaderMaterial setup
```tsx
import { shaderMaterial } from "@react-three/drei";
import { extend, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";

const GradientNoiseMaterial = shaderMaterial(
  { uTime: 0, uColorA: new THREE.Color("#1d1d2e"), uColorB: new THREE.Color("#6a6ad8") },
  // vertex shader
  `varying vec2 vUv;
   void main() {
     vUv = uv;
     gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
   }`,
  // fragment shader
  `uniform float uTime;
   uniform vec3 uColorA;
   uniform vec3 uColorB;
   varying vec2 vUv;
   void main() {
     float n = sin(vUv.x * 6.0 + uTime) * 0.5 + 0.5;
     gl_FragColor = vec4(mix(uColorA, uColorB, n), 1.0);
   }`
);
extend({ GradientNoiseMaterial });

function Surface() {
  const ref = useRef<any>();
  useFrame((_, delta) => { ref.current.uTime += delta; });
  return (
    <mesh>
      <planeGeometry args={[4, 4, 1, 1]} />
      {/* @ts-ignore */}
      <gradientNoiseMaterial ref={ref} />
    </mesh>
  );
}
```

## Uniform discipline
- Update time-based uniforms in `useFrame`, never in React state — a state update re-renders the
  component tree every frame, which is the single biggest self-inflicted perf bug in shader work.
- Batch uniforms that change together into one object uniform instead of many scalar uniforms,
  to cut the number of GPU calls per frame.

## Precision & portability
- Default to `precision mediump float;` for mobile-safe fragment shaders; only raise to `highp`
  when a visible banding artifact proves it's needed.
- Avoid dynamic branching (`if` on a uniform that changes per-pixel) in the fragment shader on
  the hot path — prefer `mix()`/`step()` to keep the GPU pipeline flat.
- Test on an actual mid-tier Android device or its throttled Chrome DevTools profile, not only a
  desktop GPU — shader cost that's invisible on a desktop GPU can tank frame time on mobile.

## Fallback for low-end devices / lost context
```tsx
const [glError, setGlError] = useState(false);
<Canvas onCreated={({ gl }) => {
  gl.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    setGlError(true); // swap to Lottie/poster fallback — see Failure handling in SKILL.md
  });
}}>
```

## Common pitfalls
- Compiling a new shader program per instance (e.g. inside a `.map()` over items) instead of
  sharing one `ShaderMaterial` with per-instance uniforms — this is a frequent cause of jank when
  instantiating particle systems or grids.
- Forgetting `varying` interpolation precision mismatches between vertex and fragment shader,
  which silently produces black or garbled output on some mobile GPUs.
- Leaving `uTime` uncapped over a long session — wrap with `mod(uTime, large_number)` if the
  shader runs for hours, to avoid floating-point precision loss.
