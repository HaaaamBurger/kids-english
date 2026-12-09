"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BlockWorldScene } from "./block-world-scene";

/*
  Live 3D backdrop for the blocky world: floating voxel islands, cube trees, a waterfall,
  drifting clouds and our green character Kubik. Everything is built from boxes in code.

  - Renders only while visible on screen and while the tab is active.
  - With "reduce motion" turned on, draws a single still frame.
  - Falls back to the flat SVG scene when WebGL is unavailable.
*/

export const PALETTE = {
  grass: ["#8bd450", "#9be15d", "#7cc843"],
  dirt: ["#b8794c", "#c98a5a", "#a96c42"],
  stone: ["#9189ad", "#a49cbf", "#857da3"],
  leaves: ["#5fb446", "#4f9d3a", "#6cc24f"],
  trunk: ["#8a5a3b"],
  water: ["#93c5fd", "#bfdbfe"],
  flower: ["#f9a8d4", "#fdba74", "#ffffff"],
};

export type Voxel = { x: number; y: number; z: number; color: string };

/** Deterministic pseudo-random so the world looks the same on every visit. */
export const createRandom = (seed: number) => {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
};

export const pick = (colors: string[], random: () => number) => colors[Math.floor(random() * colors.length)] ?? colors[0];

/** A floating island: grass on top, then dirt and stone layers that shrink into a point underneath. */
const buildIsland = (radius: number, depth: number, random: () => number): Voxel[] => {
  const voxels: Voxel[] = [];
  for (let layer = 0; layer < depth; layer += 1) {
    const layerRadius = radius * (1 - layer / (depth + 0.6));
    const r = Math.ceil(layerRadius);
    for (let x = -r; x <= r; x += 1) {
      for (let z = -r; z <= r; z += 1) {
        const distance = Math.sqrt(x * x + z * z) + random() * 0.7;
        if (distance > layerRadius) continue;
        const palette = layer === 0 ? PALETTE.grass : layer < depth - 2 ? PALETTE.dirt : PALETTE.stone;
        voxels.push({ x, y: -layer, z, color: pick(palette, random) });
      }
    }
  }
  return voxels;
};

export const buildTree = (x: number, z: number, height: number, random: () => number): Voxel[] => {
  const voxels: Voxel[] = [];
  for (let y = 1; y <= height; y += 1) voxels.push({ x, y, z, color: PALETTE.trunk[0] ?? "#8a5a3b" });
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dy = 0; dy <= 1; dy += 1) {
        if (dy === 1 && Math.abs(dx) + Math.abs(dz) === 2) continue;
        voxels.push({ x: x + dx, y: height + 1 + dy, z: z + dz, color: pick(PALETTE.leaves, random) });
      }
    }
  }
  voxels.push({ x, y: height + 3, z, color: pick(PALETTE.leaves, random) });
  return voxels;
};

export const createVoxelMesh = (voxels: Voxel[]) => {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geometry, material, voxels.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  voxels.forEach((voxel, index) => {
    matrix.setPosition(voxel.x, voxel.y, voxel.z);
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, color.set(voxel.color));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export type FloatingIsland = { group: THREE.Group; baseY: number; phase: number };

export const createIsland = (
  position: [number, number, number],
  radius: number,
  depth: number,
  seed: number,
  extras: (random: () => number) => Voxel[] = () => [],
): FloatingIsland => {
  const random = createRandom(seed);
  const group = new THREE.Group();
  group.add(createVoxelMesh([...buildIsland(radius, depth, random), ...extras(random)]));
  group.position.set(...position);
  return { group, baseY: position[1], phase: seed % 7 };
};

export const box = (size: [number, number, number], color: string, position: [number, number, number]) => {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 }),
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  return mesh;
};

const JACKET_RED = "#e23d3d";
const FUR_WHITE = "#fbfbff";

/** Winter outfit: a red puffy jacket with white fur trim and a red Santa hat with a pompom. */
const dressForWinter = (kubik: THREE.Group) => {
  kubik.add(box([1.05, 0.9, 0.6], JACKET_RED, [0, 1.12, 0]));
  kubik.add(box([1.1, 0.16, 0.66], FUR_WHITE, [0, 0.72, 0]));
  kubik.add(box([0.14, 0.7, 0.05], FUR_WHITE, [0, 1.15, 0.31]));
  kubik.add(box([0.3, 0.8, 0.36], JACKET_RED, [-0.66, 1.1, 0]));
  kubik.add(box([0.3, 0.8, 0.36], JACKET_RED, [0.66, 1.1, 0]));
  kubik.add(box([0.34, 0.14, 0.4], FUR_WHITE, [-0.66, 0.7, 0]));
  kubik.add(box([0.34, 0.14, 0.4], FUR_WHITE, [0.66, 0.7, 0]));
  kubik.add(box([1.2, 0.26, 1.2], FUR_WHITE, [0, 2.66, 0]));
  kubik.add(box([0.95, 0.4, 0.95], JACKET_RED, [0, 2.98, 0]));
  kubik.add(box([0.62, 0.36, 0.62], JACKET_RED, [0.1, 3.34, -0.05]));
  kubik.add(box([0.36, 0.3, 0.36], JACKET_RED, [0.36, 3.56, -0.1]));
  kubik.add(box([0.34, 0.34, 0.34], FUR_WHITE, [0.6, 3.6, -0.1]));
};

/** Kubik: lime cube head, violet shirt, dark legs. Faces the camera. `winter` adds a jacket and a Santa hat. */
export const createKubik = ({ winter = false }: { winter?: boolean } = {}) => {
  const kubik = new THREE.Group();
  kubik.add(box([0.35, 0.7, 0.35], "#241b33", [-0.22, 0.35, 0]));
  kubik.add(box([0.35, 0.7, 0.35], "#241b33", [0.22, 0.35, 0]));
  if (winter) {
    dressForWinter(kubik);
  } else {
    kubik.add(box([0.95, 0.85, 0.5], "#7c3aed", [0, 1.1, 0]));
    kubik.add(box([0.25, 0.75, 0.3], "#7c3aed", [-0.62, 1.1, 0]));
    kubik.add(box([0.25, 0.75, 0.3], "#7c3aed", [0.62, 1.1, 0]));
  }
  kubik.add(box([1.05, 1.05, 1.05], "#c6ec7a", [0, 2.05, 0]));
  kubik.add(box([0.2, 0.24, 0.05], "#241b33", [-0.22, 2.12, 0.53]));
  kubik.add(box([0.2, 0.24, 0.05], "#241b33", [0.22, 2.12, 0.53]));
  kubik.add(box([0.42, 0.1, 0.05], "#241b33", [0, 1.82, 0.53]));
  return kubik;
};

export const createCloud = (random: () => number) => {
  const cloud = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.9 });
  const pieces = 3 + Math.floor(random() * 3);
  for (let index = 0; index < pieces; index += 1) {
    const piece = new THREE.Mesh(new THREE.BoxGeometry(1.6 + random() * 1.4, 0.7, 1.2 + random()), material);
    piece.position.set(index * 1.1, random() * 0.4, random() * 0.6);
    cloud.add(piece);
  }
  return cloud;
};

/** A column of water drops that loops from the island edge down into the mist. */
export const createWaterfall = (top: [number, number, number], height: number) => {
  const drops: THREE.Mesh[] = [];
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: PALETTE.water[0], transparent: true, opacity: 0.85 });
  for (let index = 0; index < 18; index += 1) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), material);
    drop.position.set(top[0], top[1] - (index / 18) * height, top[2]);
    group.add(drop);
    drops.push(drop);
  }
  return { group, drops, top, height };
};

const SNOW_COLORS = ["#ffffff", "#f4f8ff", "#e8f0fc"];
const FROST_TINT = "#cfdcf2";
const SNOW_DEPTH = 0.3;

/**
  Winter: a thin snow cap lies on the topmost block of every column (ground, tree tops, roofs),
  so the green and brown sides still show. Everything below gets a light frosty tint.
*/
export const frostIsland = (island: FloatingIsland) => {
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const color = new THREE.Color();
  const frost = new THREE.Color(FROST_TINT);
  const caps: Voxel[] = [];
  island.group.traverse((object) => {
    if (!(object instanceof THREE.InstancedMesh)) return;
    const tops = new Map<string, THREE.Vector3>();
    for (let index = 0; index < object.count; index++) {
      object.getMatrixAt(index, matrix);
      position.setFromMatrixPosition(matrix);
      const key = `${Math.round(position.x)}:${Math.round(position.z)}`;
      const top = tops.get(key);
      if (!top || position.y > top.y) tops.set(key, position.clone());
      object.getColorAt(index, color);
      object.setColorAt(index, color.lerp(frost, 0.12));
    }
    if (object.instanceColor) object.instanceColor.needsUpdate = true;
    tops.forEach((top) =>
      caps.push({ x: top.x, y: top.y + 0.5 + SNOW_DEPTH / 2, z: top.z, color: SNOW_COLORS[caps.length % SNOW_COLORS.length] ?? "#ffffff" }),
    );
  });
  if (caps.length === 0) return;
  const snow = createVoxelMesh(caps);
  snow.geometry.dispose();
  snow.geometry = new THREE.BoxGeometry(1.04, SNOW_DEPTH, 1.04);
  snow.castShadow = false;
  island.group.add(snow);
};

const createFlakeTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.45, "rgba(255,255,255,0.9)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

type SnowBounds = { min: [number, number, number]; max: [number, number, number] };

/** Falling snow as one cheap point cloud (a single draw call). Call `update` every frame. */
export const createSnowfall = (count: number, { min, max }: SnowBounds, seed = 5) => {
  const random = createRandom(seed);
  const span = (axis: 0 | 1 | 2) => min[axis] + random() * (max[axis] - min[axis]);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    positions.set([span(0), span(1), span(2)], index * 3);
    speeds[index] = 1.2 + random() * 1.6;
    phases[index] = random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", attribute);
  const texture = createFlakeTexture();
  const material = new THREE.PointsMaterial({
    size: 0.8,
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.95,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  const update = (delta: number, time: number) => {
    const step = Math.min(delta, 0.1);
    for (let index = 0; index < count; index++) {
      const offset = index * 3;
      const sway = Math.sin(time * 0.8 + (phases[index] ?? 0)) * 0.6 * step;
      positions[offset] = (positions[offset] ?? 0) + sway;
      positions[offset + 1] = (positions[offset + 1] ?? 0) - (speeds[index] ?? 1.5) * step;
      if ((positions[offset + 1] ?? 0) < min[1]) {
        positions[offset] = span(0);
        positions[offset + 1] = max[1];
        positions[offset + 2] = span(2);
      }
    }
    attribute.needsUpdate = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  };

  return { points, update, dispose };
};

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const hasWebGl = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

type Framing = "banner" | "fullscreen";

/** Where the camera looks. Fullscreen looks below the islands so they float in the top half, above the page content. */
const FRAMING_TARGETS: Record<Framing, [number, number, number]> = {
  banner: [-4, 2, -2],
  fullscreen: [2, -7, -2],
};

export const BlockWorld3D = ({ className, framing = "banner" }: { className?: string; framing?: Framing }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [supported] = useState(() => (typeof window === "undefined" ? true : hasWebGl()));

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !supported) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#d9e8ff");
    scene.fog = new THREE.Fog("#ece6fb", 40, 95);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    // Looking left of the islands pushes them to the right half, clear of the info card.
    const target = new THREE.Vector3(...FRAMING_TARGETS[framing]);

    scene.add(new THREE.HemisphereLight("#e0ecff", "#c4b5fd", 1.4));
    const sun = new THREE.DirectionalLight("#fff3dc", 2.4);
    sun.position.set(14, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    scene.add(sun);

    const islands: FloatingIsland[] = [
      createIsland([9, 0, 0], 5.2, 6, 11, (random) => [
        ...buildTree(-3, -2, 3, random),
        ...buildTree(3, -3, 4, random),
        { x: -1, y: 1, z: 2, color: pick(PALETTE.flower, random) },
        { x: 2, y: 1, z: 3, color: pick(PALETTE.flower, random) },
        { x: 4, y: 1, z: 1, color: "#fb923c" },
      ]),
      createIsland([18, 4, -6], 3.4, 5, 23, (random) => buildTree(0, -1, 3, random)),
      createIsland([1, 5, -9], 2.6, 4, 37, (random) => [{ x: 0, y: 1, z: 0, color: pick(PALETTE.flower, random) }]),
      createIsland([21, -3, 3], 1.8, 3, 41),
      createIsland([4, -4, 4], 1.4, 3, 53),
    ];
    islands.forEach((island) => scene.add(island.group));

    const kubik = createKubik();
    kubik.position.set(0.5, 0.5, 1.5);
    kubik.rotation.y = -0.35;
    islands[0]?.group.add(kubik);

    const waterfall = createWaterfall([20.5, 4, -4.5], 16);
    scene.add(waterfall.group);

    const cloudRandom = createRandom(97);
    const clouds = Array.from({ length: 6 }, (_, index) => {
      const cloud = createCloud(cloudRandom);
      cloud.position.set(-10 + index * 7 + cloudRandom() * 3, 8 + cloudRandom() * 6, -14 + cloudRandom() * 10);
      scene.add(cloud);
      return cloud;
    });

    const loose = createVoxelMesh(
      Array.from({ length: 10 }, (_, index) => {
        const random = createRandom(200 + index);
        return {
          x: Math.round(random() * 26 - 2),
          y: Math.round(random() * 12 - 3),
          z: Math.round(random() * 10 - 10),
          color: pick([...PALETTE.grass, ...PALETTE.dirt, ...PALETTE.flower], random),
        };
      }),
    );
    scene.add(loose);

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      renderer.setSize(clientWidth, clientHeight, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = clientWidth / clientHeight;
      // Wide banners need the camera further back so the islands still fit.
      const distance = (framing === "fullscreen" ? 44 : 32) + Math.max(0, 3.6 - camera.aspect) * 7;
      camera.position.set(target.x - 4, target.y + 9, target.z + distance);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };

    const reduceMotion = prefersReducedMotion();
    const clock = new THREE.Clock();
    let frame = 0;
    let visible = true;

    const renderFrame = () => {
      const time = reduceMotion ? 0 : clock.getElapsedTime();
      islands.forEach((island) => {
        island.group.position.y = island.baseY + Math.sin(time * 0.6 + island.phase) * 0.35;
      });
      kubik.position.y = 0.5 + Math.abs(Math.sin(time * 2.2)) * 0.25;
      kubik.rotation.y = -0.35 + Math.sin(time * 0.8) * 0.25;
      clouds.forEach((cloud, index) => {
        cloud.position.x += reduceMotion ? 0 : 0.004 + index * 0.0008;
        if (cloud.position.x > 34) cloud.position.x = -14;
      });
      waterfall.drops.forEach((drop, index) => {
        const progress = ((time * 0.35 + index / waterfall.drops.length) % 1 + 1) % 1;
        // Follow the island it pours from, so the water stays attached while the island bobs.
        drop.position.y = (islands[1]?.group.position.y ?? waterfall.top[1]) - progress * waterfall.height;
        drop.scale.setScalar(1 - progress * 0.5);
      });
      camera.position.x = target.x - 4 + Math.sin(time * 0.15) * 1.2;
      camera.lookAt(target);
      renderer.render(scene, camera);
    };

    const loop = () => {
      renderFrame();
      if (!reduceMotion && visible && document.visibilityState === "visible") frame = requestAnimationFrame(loop);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      if (visible && document.visibilityState === "visible") loop();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduceMotion) renderFrame();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      restart();
    });
    intersectionObserver.observe(container);
    document.addEventListener("visibilitychange", restart);

    resize();
    loop();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", restart);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [supported, framing]);

  if (!supported) return <BlockWorldScene className={className} />;

  return <div ref={containerRef} aria-hidden="true" className={className} />;
};
