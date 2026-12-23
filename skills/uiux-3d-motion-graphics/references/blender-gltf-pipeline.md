# Blender → glTF/GLB Asset Pipeline

## When to reach for this file
Whenever a custom 3D model, environment, or character rig needs to go from Blender into a web
scene (`references/threejs-r3f.md`). This is an authoring/export pipeline, not a runtime skill —
no code here runs in the browser.

## Export settings (Blender's built-in glTF 2.0 exporter)
- Format: **glTF Binary (.glb)** — single file, easiest to version and load; avoid the separate
  `.gltf + .bin + textures` form unless a pipeline step specifically needs the textures split out.
- Compression: enable **Draco mesh compression** in the exporter (`Compression` section). This is
  the single highest-leverage size reduction for geometry-heavy models.
- Apply Modifiers: always on, so subdivision/mirror/array modifiers are baked into the exported
  mesh rather than requiring the runtime to resolve them.
- Include: export only what the scene needs (uncheck Cameras/Lights unless the web scene reuses
  Blender's camera/lighting setup deliberately).
- Textures: export at the resolution actually needed on screen, not the working resolution — a
  4K texture on an object that renders at 200px on screen is wasted bandwidth and GPU memory.

## Texture compression after export (KTX2 / Basis Universal)
```bash
# via glTF-Transform CLI
npx @gltf-transform/cli optimize input.glb output.glb --texture-compress webp
npx @gltf-transform/cli etc1s input.glb output-ktx2.glb   # Basis/KTX2 for GPU-native decoding
```
KTX2 textures decode directly on the GPU instead of the CPU-bound PNG/JPEG decode path — this
matters most for scenes with many textured objects (configurators, product grids).

## Loading the result in R3F
```tsx
const { scene } = useGLTF("/models/product.glb"); // drei's useGLTF auto-detects Draco + KTX2
                                                     // when the matching loaders are registered
```
`@react-three/drei`'s `useGLTF` ships a default Draco decoder path; verify it resolves correctly
in the deployed environment (some hosts need the decoder's `.wasm` files served from a stable,
cacheable path — see the project's `next.config.js` / static asset config).

## Polycount and draw-call budget guidance
| Scene role | Target triangle budget (mid-tier mobile) |
|---|---|
| Single hero product, orbit-controlled | 50k–150k triangles |
| Background/decorative scene element | 10k–30k triangles |
| Configurator with swappable parts | 150k–300k triangles total, LOD'd per part |

If a model exceeds budget, decimate in Blender (`Decimate` modifier, Planar or Collapse mode)
before export rather than relying on runtime LOD alone — fixing geometry at authoring time is
cheaper than compensating for it in code.

## Common pitfalls
- Forgetting "Apply Modifiers" and shipping a glTF that renders wrong because the runtime doesn't
  resolve Blender-specific modifiers.
- Baking lighting into vertex colors or lightmaps that assume Blender's renderer (Cycles/Eevee)
  instead of Three.js's PBR pipeline — re-bake or re-light for the target renderer.
- Non-uniform scale left on an object's transform in Blender, which can break physics/collision
  and normal-mapping once imported — apply scale (Ctrl+A → Scale) before export.
- Shipping untriangulated n-gons; enable triangulation in the exporter to avoid inconsistent
  rendering across different glTF loaders.
