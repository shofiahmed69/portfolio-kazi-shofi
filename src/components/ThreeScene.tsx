"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface ThreeSceneProps {
  variant?: "hero" | "ambient";
}

interface Ripple {
  x: number;
  y: number;
  z: number;
  startTime: number;
}

interface NodeParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

function createSoftCircleTexture(): THREE.CanvasTexture | null {
  const size = 64;
  const offscreen = document.createElement("canvas");
  offscreen.width = size;
  offscreen.height = size;
  const ctx = offscreen.getContext("2d");
  if (!ctx) return null;

  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.28, "rgba(235, 240, 245, 0.85)");
  gradient.addColorStop(0.65, "rgba(180, 190, 205, 0.2)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(offscreen);
  texture.needsUpdate = true;
  return texture;
}

function getInitialReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function ThreeScene({ variant = "ambient" }: ThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(getInitialReducedMotion);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const isPausedRef = useRef<boolean>(isPaused);
  const requestSingleRenderRef = useRef<(() => void) | null>(null);
  const resumeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
    if (!isPaused) {
      resumeLoopRef.current?.();
    } else {
      requestSingleRenderRef.current?.();
    }
  }, [isPaused]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const isNarrowOrCoarse =
      width < 768 || window.matchMedia("(pointer: coarse)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x050505, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.032);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 120);
    camera.position.set(0, 1.2, 14);
    camera.lookAt(0, 0, 0);

    // Track disposable textures/geometries/materials
    const disposables: Array<{ dispose: () => void }> = [];

    // ---------------------------------------------------------
    // Layer A: Architectural Precision Wave Terrain
    // ---------------------------------------------------------
    const terrainGeo = new THREE.PlaneGeometry(56, 42, 44, 34);
    disposables.push(terrainGeo);

    const terrainPosAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const terrainCount = terrainPosAttr.count;
    const terrainBaseX = new Float32Array(terrainCount);
    const terrainBaseY = new Float32Array(terrainCount);
    for (let i = 0; i < terrainCount; i++) {
      terrainBaseX[i] = terrainPosAttr.getX(i);
      terrainBaseY[i] = terrainPosAttr.getY(i);
    }

    const terrainGroup = new THREE.Group();
    terrainGroup.rotation.x = -Math.PI / 2.25;
    terrainGroup.position.set(0, -5.2, -6);

    const terrainWireMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.055,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainWireMat);
    disposables.push(terrainWireMat);

    const terrainDotsMat = new THREE.PointsMaterial({
      color: 0xe5e7eb,
      size: 0.075,
      transparent: true,
      opacity: 0.25,
      sizeAttenuation: true,
    });
    const terrainPoints = new THREE.Points(terrainGeo, terrainDotsMat);
    disposables.push(terrainDotsMat);

    terrainGroup.add(terrainMesh);
    terrainGroup.add(terrainPoints);
    scene.add(terrainGroup);

    // For raycasting clicks onto the terrain plane
    const raycaster = new THREE.Raycaster();
    const clickNdc = new THREE.Vector2();
    const terrainWorldMatrixInv = new THREE.Matrix4();
    const localRipplePoint = new THREE.Vector3();
    const worldRippleHit = new THREE.Vector3();
    const ripplePlaneNormal = new THREE.Vector3();
    const ripplePlanePoint = new THREE.Vector3();
    const mathematicalTerrainPlane = new THREE.Plane();

    const maxRipples = 4;
    const ripples: Ripple[] = [];

    // ---------------------------------------------------------
    // Layer B: Interactive 3D Constellation Node Network
    // ---------------------------------------------------------
    const nodeCount = isNarrowOrCoarse ? 52 : 105;
    const nodes: NodeParticle[] = [];
    const boundsX = 14;
    const boundsYMin = -6;
    const boundsYMax = 8;
    const boundsZMin = -10;
    const boundsZMax = 4;

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: (Math.random() * 2 - 1) * boundsX,
        y: boundsYMin + Math.random() * (boundsYMax - boundsYMin),
        z: boundsZMin + Math.random() * (boundsZMax - boundsZMin),
        vx: (Math.random() - 0.5) * 0.0085,
        vy: (Math.random() - 0.5) * 0.0065,
        vz: (Math.random() - 0.5) * 0.0055,
      });
    }

    const nodePositions = new Float32Array(nodeCount * 3);
    const nodeGeo = new THREE.BufferGeometry();
    const nodePosAttr = new THREE.BufferAttribute(nodePositions, 3);
    nodePosAttr.setUsage(THREE.DynamicDrawUsage);
    nodeGeo.setAttribute("position", nodePosAttr);
    disposables.push(nodeGeo);

    const spriteTexture = createSoftCircleTexture();
    if (spriteTexture) disposables.push(spriteTexture);

    const nodeMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: isNarrowOrCoarse ? 0.24 : 0.22,
      map: spriteTexture ?? undefined,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    disposables.push(nodeMat);
    scene.add(nodePoints);

    // Pre-allocated edge buffers (zero per-frame allocations)
    const maxSegments = (nodeCount * (nodeCount - 1)) / 2;
    const linePositions = new Float32Array(maxSegments * 6);
    const lineColors = new Float32Array(maxSegments * 6);
    const lineGeo = new THREE.BufferGeometry();
    const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
    const lineColAttr = new THREE.BufferAttribute(lineColors, 3);
    linePosAttr.setUsage(THREE.DynamicDrawUsage);
    lineColAttr.setUsage(THREE.DynamicDrawUsage);
    lineGeo.setAttribute("position", linePosAttr);
    lineGeo.setAttribute("color", lineColAttr);
    lineGeo.setDrawRange(0, 0);
    disposables.push(lineGeo);

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const constellationLines = new THREE.LineSegments(lineGeo, lineMat);
    disposables.push(lineMat);
    scene.add(constellationLines);

    // ---------------------------------------------------------
    // Layer C: Hero Architectural Geodesic Orbital Core
    // ---------------------------------------------------------
    let heroGroup: THREE.Group | null = null;
    let innerCore: THREE.Mesh | null = null;
    let outerShell: THREE.LineSegments | null = null;
    let ringA: THREE.Group | null = null;
    let ringB: THREE.Group | null = null;
    let heroBasePos = new THREE.Vector3(4.1, 0.35, 1.0);

    const updateHeroBasePosition = (w: number) => {
      if (w >= 1024) {
        heroBasePos = new THREE.Vector3(4.1, 0.35, 1.0);
      } else {
        heroBasePos = new THREE.Vector3(0, 1.5, -1.8);
      }
    };

    if (variant === "hero") {
      updateHeroBasePosition(width);

      // Studio monochrome lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(6, 8, 8);
      const rimLight = new THREE.DirectionalLight(0x94a3b8, 1.6);
      rimLight.position.set(-7, -3, -5);
      const fillLight = new THREE.PointLight(0xffffff, 1.0, 20);
      fillLight.position.set(2, 4, 6);
      scene.add(ambientLight, keyLight, rimLight, fillLight);

      heroGroup = new THREE.Group();
      heroGroup.position.copy(heroBasePos);

      // Inner obsidian faceted icosahedron
      const coreGeo = new THREE.IcosahedronGeometry(1.55, 1);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x0b0b0b,
        metalness: 0.88,
        roughness: 0.22,
        flatShading: true,
      });
      innerCore = new THREE.Mesh(coreGeo, coreMat);
      disposables.push(coreGeo, coreMat);
      heroGroup.add(innerCore);

      // Outer geodesic wireframe shell
      const shellSourceGeo = new THREE.IcosahedronGeometry(2.2, 2);
      const shellEdgesGeo = new THREE.EdgesGeometry(shellSourceGeo);
      shellSourceGeo.dispose();
      const shellMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.18,
      });
      outerShell = new THREE.LineSegments(shellEdgesGeo, shellMat);
      disposables.push(shellEdgesGeo, shellMat);
      heroGroup.add(outerShell);

      // Orbital gyroscope ring A + 2 satellite spheres
      ringA = new THREE.Group();
      const torusAGeo = new THREE.TorusGeometry(2.95, 0.012, 12, 120);
      const torusAMat = new THREE.MeshBasicMaterial({
        color: 0xd4d4d8,
        transparent: true,
        opacity: 0.22,
      });
      const torusA = new THREE.Mesh(torusAGeo, torusAMat);
      disposables.push(torusAGeo, torusAMat);
      ringA.add(torusA);

      const satGeo = new THREE.SphereGeometry(0.055, 10, 10);
      const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      disposables.push(satGeo, satMat);

      const satA1 = new THREE.Mesh(satGeo, satMat);
      satA1.position.set(2.95, 0, 0);
      const satA2 = new THREE.Mesh(satGeo, satMat);
      satA2.position.set(-2.95, 0, 0);
      ringA.add(satA1, satA2);
      ringA.rotation.set(Math.PI * 0.36, 0.22, 0.12);
      heroGroup.add(ringA);

      // Orbital gyroscope ring B + 2 satellite spheres
      ringB = new THREE.Group();
      const torusBGeo = new THREE.TorusGeometry(3.55, 0.008, 12, 120);
      const torusBMat = new THREE.MeshBasicMaterial({
        color: 0xd4d4d8,
        transparent: true,
        opacity: 0.14,
      });
      const torusB = new THREE.Mesh(torusBGeo, torusBMat);
      disposables.push(torusBGeo, torusBMat);
      ringB.add(torusB);

      const satB1 = new THREE.Mesh(satGeo, satMat);
      satB1.position.set(0, 3.55, 0);
      const satB2 = new THREE.Mesh(satGeo, satMat);
      satB2.position.set(0, -3.55, 0);
      ringB.add(satB1, satB2);
      ringB.rotation.set(Math.PI * -0.26, 0.65, -0.3);
      heroGroup.add(ringB);

      scene.add(heroGroup);
    }

    // ---------------------------------------------------------
    // Interactive State (Pointer, Scroll, Pulse, Visibility)
    // ---------------------------------------------------------
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);
    const pointerWorld = new THREE.Vector3(0, 0, 0);
    const unprojectVec = new THREE.Vector3();
    const cameraDir = new THREE.Vector3();

    let scrollTarget = Math.min(1.5, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 1.1)));
    let scrollCurrent = scrollTarget;
    let pulseVelocity = 0;

    let rafId: number | null = null;
    let elapsedTime = 0;
    let lastNow = performance.now();
    let isDocumentHidden = document.hidden;
    let isContentSkipped = false;
    let isDisposed = false;

    const updateTerrain = (t: number) => {
      for (let i = 0; i < terrainCount; i++) {
        const bx = terrainBaseX[i];
        const by = terrainBaseY[i];
        let h =
          Math.sin(bx * 0.18 + t * 0.52) * Math.cos(by * 0.16 + t * 0.36) * 0.95 +
          Math.sin((bx + by) * 0.11 - t * 0.32) * 0.45;

        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const age = t - rip.startTime;
          if (age < 0 || age > 4.2) continue;
          const dx = bx - rip.x;
          const dy = by - rip.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const waveRadius = age * 7.5;
          const envelope = Math.exp(-Math.pow(dist - waveRadius, 2) / 5.5) * Math.exp(-age * 0.72);
          h += Math.sin((dist - waveRadius) * 1.9) * 1.25 * envelope;
        }

        terrainPosAttr.setZ(i, h);
      }
      // Prune expired ripples
      for (let r = ripples.length - 1; r >= 0; r--) {
        if (t - ripples[r].startTime > 4.2) {
          ripples.splice(r, 1);
        }
      }
      terrainPosAttr.needsUpdate = true;
    };

    const updateConstellation = (advanceMotion: boolean) => {
      // Project pointer into z = 0 plane in world space
      unprojectVec.set(pointerCurrent.x, pointerCurrent.y, 0.5).unproject(camera);
      cameraDir.copy(unprojectVec).sub(camera.position).normalize();
      if (Math.abs(cameraDir.z) > 0.001) {
        const distToPlane = -camera.position.z / cameraDir.z;
        pointerWorld.copy(camera.position).addScaledVector(cameraDir, distToPlane);
      }

      for (let i = 0; i < nodeCount; i++) {
        const n = nodes[i];
        if (advanceMotion) {
          n.x += n.vx;
          n.y += n.vy;
          n.z += n.vz;

          if (n.x < -boundsX || n.x > boundsX) n.vx *= -1;
          if (n.y < boundsYMin || n.y > boundsYMax) n.vy *= -1;
          if (n.z < boundsZMin || n.z > boundsZMax) n.vz *= -1;

          // Gentle magnetic attraction / swirl toward pointer
          const dxp = pointerWorld.x - n.x;
          const dyp = pointerWorld.y - n.y;
          const distP = Math.sqrt(dxp * dxp + dyp * dyp);
          if (distP > 0.4 && distP < 4.5) {
            const strength = (1 - distP / 4.5) * 0.0045;
            n.x += (dxp - dyp * 0.35) * strength;
            n.y += (dyp + dxp * 0.35) * strength;
          }
        }

        const idx = i * 3;
        nodePositions[idx] = n.x;
        nodePositions[idx + 1] = n.y;
        nodePositions[idx + 2] = n.z;
      }
      nodePosAttr.needsUpdate = true;

      const maxDist = 3.2;
      const maxDistSq = maxDist * maxDist;
      let segIdx = 0;

      for (let i = 0; i < nodeCount; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodeCount; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dz = a.z - b.z;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq < maxDistSq) {
            const d = Math.sqrt(dSq);
            const alpha = 1 - d / maxDist;
            const midX = (a.x + b.x) * 0.5;
            const midY = (a.y + b.y) * 0.5;
            const pDx = midX - pointerWorld.x;
            const pDy = midY - pointerWorld.y;
            const pDistSq = pDx * pDx + pDy * pDy;
            const boost = pDistSq < 12 ? (1 - Math.sqrt(pDistSq) / 3.46) * 0.55 : 0;

            const shade = Math.min(1, alpha * 0.72 + boost * alpha);
            const base = segIdx * 6;

            linePositions[base] = a.x;
            linePositions[base + 1] = a.y;
            linePositions[base + 2] = a.z;
            linePositions[base + 3] = b.x;
            linePositions[base + 4] = b.y;
            linePositions[base + 5] = b.z;

            // Fade cleanly from silver-white to #050505
            const rCol = 0.02 + shade * 0.94;
            const gCol = 0.02 + shade * 0.96;
            const bCol = 0.02 + shade * 0.98;
            lineColors[base] = rCol;
            lineColors[base + 1] = gCol;
            lineColors[base + 2] = bCol;
            lineColors[base + 3] = rCol;
            lineColors[base + 4] = gCol;
            lineColors[base + 5] = bCol;

            segIdx++;
          }
        }
      }

      lineGeo.setDrawRange(0, segIdx * 2);
      linePosAttr.needsUpdate = true;
      lineColAttr.needsUpdate = true;
    };

    const updateHero = (dt: number, t: number) => {
      if (!heroGroup || !innerCore || !outerShell || !ringA || !ringB) return;

      // Scroll choreography: recede z (+1 -> -6.5), scale (1 -> 0.72), elevate gently
      const s = Math.min(1.5, Math.max(0, scrollCurrent));
      const clamped01 = Math.min(1, s);
      const targetZ = heroBasePos.z - clamped01 * 7.5;
      const targetScale = 1 - clamped01 * 0.28;
      const targetY = heroBasePos.y + clamped01 * 1.1 + Math.sin(t * 0.75) * 0.14;

      heroGroup.position.x = heroBasePos.x + pointerCurrent.x * 0.28;
      heroGroup.position.y = targetY + pointerCurrent.y * 0.18;
      heroGroup.position.z = targetZ;
      heroGroup.scale.setScalar(targetScale);

      // Smooth pointer tilt + decaying click pulse velocity
      const spin = dt * (1 + pulseVelocity);
      innerCore.rotation.y += 0.22 * spin;
      innerCore.rotation.x += 0.1 * spin;
      outerShell.rotation.y -= 0.12 * spin;
      outerShell.rotation.z += 0.06 * spin;

      ringA.rotation.z += 0.24 * spin;
      ringB.rotation.z -= 0.18 * spin;
      ringB.rotation.x += 0.05 * spin;

      heroGroup.rotation.y = THREE.MathUtils.lerp(
        heroGroup.rotation.y,
        pointerCurrent.x * 0.38,
        0.06
      );
      heroGroup.rotation.x = THREE.MathUtils.lerp(
        heroGroup.rotation.x,
        -pointerCurrent.y * 0.24,
        0.06
      );

      pulseVelocity *= Math.exp(-dt * 2.8);
      if (pulseVelocity < 0.001) pulseVelocity = 0;
    };

    const renderFrame = (dt: number, advanceMotion: boolean) => {
      if (advanceMotion) {
        elapsedTime += dt;
      }

      pointerCurrent.x = THREE.MathUtils.lerp(pointerCurrent.x, pointerTarget.x, 0.055);
      pointerCurrent.y = THREE.MathUtils.lerp(pointerCurrent.y, pointerTarget.y, 0.055);
      scrollCurrent = THREE.MathUtils.lerp(scrollCurrent, scrollTarget, 0.075);

      // Subtle camera parallax
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerCurrent.x * 0.85, 0.05);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.2 + pointerCurrent.y * 0.55, 0.05);
      camera.lookAt(0, 0, -1.5);

      updateTerrain(elapsedTime);
      updateConstellation(advanceMotion);
      updateHero(advanceMotion ? dt : 0, elapsedTime);

      renderer.render(scene, camera);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || isPausedRef.current || isDocumentHidden || isContentSkipped) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      renderFrame(dt, true);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isDisposed || isPausedRef.current || isDocumentHidden || isContentSkipped) return;
      if (rafId !== null) return;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    requestSingleRenderRef.current = () => {
      if (!isDisposed) renderFrame(0, false);
    };
    resumeLoopRef.current = startLoop;

    // Event Listeners
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      if (heroGroup) {
        updateHeroBasePosition(w);
      }
      if (isPausedRef.current || isDocumentHidden || isContentSkipped) {
        renderFrame(0, false);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerTarget.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    };

    const handleScroll = () => {
      scrollTarget = Math.min(
        1.5,
        Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 1.1))
      );
      if (isPausedRef.current) {
        scrollCurrent = scrollTarget;
        renderFrame(0, false);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (isPausedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("button[data-three-control='true']")) return;

      clickNdc.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      clickNdc.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;

      // Project click onto terrain mathematical plane
      terrainGroup.updateMatrixWorld();
      ripplePlaneNormal.set(0, 0, 1).transformDirection(terrainGroup.matrixWorld);
      ripplePlanePoint.set(0, 0, 0).applyMatrix4(terrainGroup.matrixWorld);
      mathematicalTerrainPlane.setFromNormalAndCoplanarPoint(
        ripplePlaneNormal,
        ripplePlanePoint
      );

      raycaster.setFromCamera(clickNdc, camera);
      if (raycaster.ray.intersectPlane(mathematicalTerrainPlane, worldRippleHit)) {
        terrainWorldMatrixInv.copy(terrainGroup.matrixWorld).invert();
        localRipplePoint.copy(worldRippleHit).applyMatrix4(terrainWorldMatrixInv);
        if (ripples.length >= maxRipples) ripples.shift();
        ripples.push({
          x: localRipplePoint.x,
          y: localRipplePoint.y,
          z: localRipplePoint.z,
          startTime: elapsedTime,
        });
      }

      if (variant === "hero") {
        pulseVelocity = Math.min(4.2, pulseVelocity + 2.4);
      }
    };

    const handleVisibilityChange = () => {
      isDocumentHidden = document.hidden;
      if (isDocumentHidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleContentVisibility = (event: Event) => {
      const skipped = (event as Event & { skipped?: boolean }).skipped ?? false;
      isContentSkipped = skipped;
      if (skipped) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("click", handleClick);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    container.addEventListener("contentvisibilityautostatechange", handleContentVisibility);

    // IntersectionObserver fallback for browsers without content-visibility support
    let intersectionObserver: IntersectionObserver | null = null;
    if (!("contentVisibility" in document.documentElement.style)) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isContentSkipped = !entry.isIntersecting;
            if (isContentSkipped) {
              stopLoop();
            } else {
              startLoop();
            }
          }
        },
        { rootMargin: "200px" }
      );
      intersectionObserver.observe(container);
    }

    // Initial crisp static frame
    renderFrame(0, false);

    // Start loop if not paused
    if (!isPausedRef.current) {
      startLoop();
    }

    return () => {
      isDisposed = true;
      stopLoop();
      requestSingleRenderRef.current = null;
      resumeLoopRef.current = null;

      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      container.removeEventListener(
        "contentvisibilityautostatechange",
        handleContentVisibility
      );
      intersectionObserver?.disconnect();

      for (const item of disposables) {
        item.dispose();
      }
      scene.clear();
      renderer.dispose();
    };
  }, [variant]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 bg-[#050505]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 75% 35%, rgba(255,255,255,0.06) 0%, rgba(5,5,5,0) 55%), linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 80px 80px, 80px 80px",
        }}
      />
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 bg-[#050505]"
        style={{
          contentVisibility: "auto",
          containIntrinsicSize: "auto none auto 100vh",
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      <button
        type="button"
        data-three-control="true"
        onClick={() => setIsPaused((prev) => !prev)}
        aria-label={
          isPaused ? "Play 3D background animation" : "Pause 3D background animation"
        }
        className="fixed bottom-4 right-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded border border-neutral-800 bg-[#0A0A0A]/80 backdrop-blur-md text-[10px] font-mono uppercase tracking-wider text-neutral-400 hover:text-white hover:border-neutral-600 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white cursor-pointer"
      >
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full transition-colors ${
            isPaused ? "bg-neutral-600" : "bg-white"
          }`}
        />
        <span>{isPaused ? "Play 3D" : "Pause 3D"}</span>
      </button>
    </>
  );
}
