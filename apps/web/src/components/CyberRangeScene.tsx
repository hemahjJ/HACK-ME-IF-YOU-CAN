"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Interactive 3D WebGL Cyber-Range Topology Scene.
 * - Dynamically imported with ssr: false so it never blocks initial bundle.
 * - Caps devicePixelRatio at 2 for 60fps budget.
 * - Respects prefers-reduced-motion: reduce with a static fallback.
 * - Disposes all geometries, materials, and WebGLRenderer on unmount.
 */
export function CyberRangeScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 360;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 6.2);

    const group = new THREE.Group();
    scene.add(group);

    // Core wireframe defense sphere
    const coreGeo = new THREE.IcosahedronGeometry(1.65, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x83b2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    // Inner glowing nucleus
    const innerGeo = new THREE.OctahedronGeometry(0.75, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xb6f09c,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerMesh);

    // Orbiting isolated lab nodes (3 rings)
    const ringGeo = new THREE.TorusGeometry(2.35, 0.012, 8, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xb6f09c,
      transparent: true,
      opacity: 0.3,
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = 0.25;
    group.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, ringMat);
    ring2.rotation.x = -Math.PI / 3;
    ring2.rotation.y = -0.4;
    group.add(ring2);

    // Floating node satellites
    const nodeGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const nodeMatGreen = new THREE.MeshBasicMaterial({ color: 0xb6f09c });
    const nodeMatBlue = new THREE.MeshBasicMaterial({ color: 0x83b2ff });
    const satellites: { mesh: THREE.Mesh; radius: number; speed: number; offset: number; tilt: number }[] = [];

    for (let i = 0; i < 6; i++) {
      const sat = new THREE.Mesh(nodeGeo, i % 2 === 0 ? nodeMatGreen : nodeMatBlue);
      group.add(sat);
      satellites.push({
        mesh: sat,
        radius: 2.35,
        speed: 0.45 + (i % 3) * 0.15,
        offset: (i * Math.PI) / 3,
        tilt: i % 2 === 0 ? 0.55 : -0.65,
      });
    }

    // Subtle telemetry particle field (140 particles)
    const particleCount = 140;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x83b2ff,
      size: 0.04,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("pointermove", onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      coreMesh.rotation.y = t * 0.18;
      coreMesh.rotation.x = Math.sin(t * 0.12) * 0.15;
      innerMesh.rotation.y = -t * 0.35;
      innerMesh.rotation.z = t * 0.2;

      for (const s of satellites) {
        const angle = t * s.speed + s.offset;
        s.mesh.position.x = Math.cos(angle) * s.radius;
        s.mesh.position.z = Math.sin(angle) * s.radius;
        s.mesh.position.y = Math.sin(angle) * s.radius * s.tilt;
      }

      particles.rotation.y = t * 0.03;

      // Smooth pointer parallax
      group.rotation.y += (pointerX * 0.35 - group.rotation.y) * 0.05;
      group.rotation.x += (-pointerY * 0.25 - group.rotation.x) * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      nodeGeo.dispose();
      nodeMatGreen.dispose();
      nodeMatBlue.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion || webglFailed) {
    return (
      <div className="flex h-[340px] w-full items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 text-center">
        <div className="space-y-2">
          <div className="mx-auto h-16 w-16 rounded-full border-2 border-[#B6F09C]/50 bg-[#080B10] flex items-center justify-center font-mono text-xs text-[#B6F09C]">
            3D/IDLE
          </div>
          <p className="text-xs font-mono text-[#98A6B4]">
            Isolated Cyber-Range Topology (Reduced-motion static mode)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D Cyber Range Topology"
      className="relative h-[340px] w-full cursor-grab overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#080B10]/80 active:cursor-grabbing"
    >
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded bg-[#111820]/90 px-2.5 py-1 text-[11px] font-mono text-[#B6F09C] border border-[var(--border-subtle)]">
        <span className="h-2 w-2 rounded-full bg-[#B6F09C] animate-pulse" />
        LIVE 3D RANGE TOPOLOGY · MOVE POINTER
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-[#111820]/90 px-2.5 py-1 text-[10px] font-mono text-[#83B2FF] border border-[var(--border-subtle)]">
        ISOLATION: STAGE A + B READY
      </div>
    </div>
  );
}
