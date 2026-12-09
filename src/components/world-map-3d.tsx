"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import * as THREE from "three";
import {
  buildTree,
  createCloud,
  createIsland,
  createKubik,
  createRandom,
  createVoxelMesh,
  createSnowfall,
  frostIsland,
  hasWebGl,
  pick,
  prefersReducedMotion,
  PALETTE,
  type FloatingIsland,
  type Voxel,
} from "./block-world-3d";
import { cn } from "@/lib/cn";
import { BlockWorldScene } from "./block-world-scene";

/*
  The student's home screen as a game map: a winding road of islands from Kubik's house
  to the treasure castle. Every task is an island; islands without a task yet are greyed out and locked.
  HTML markers (real links, so keyboard and screen readers work) are pinned above each island
  by projecting its 3D position to the screen on every frame.
*/

export type MapLevelState = "done" | "current" | "open";
export type MapLevel = { id: string; state: MapLevelState };
type SlotState = MapLevelState | "locked";
type Point = [number, number, number];

/** The road: Kubik's house, six task islands, then the castle. It winds away from the camera. */
const HOME: Point = [11, -3, 9];
const SLOTS: Point[] = [
  [4, -2, 8],
  [-3, -1, 5],
  [-8, 0, -1],
  [-1, 1, -5],
  [7, 2, -7],
  [12, 3, -13],
];
const CASTLE: Point = [3, 5, -19];
export const MAP_MAX_LEVELS = SLOTS.length;

const MARKER_LIFT = 3.4;
const CAMERA_TARGET = new THREE.Vector3(2, 4, -5);
const LOCKED_TINT = "#d9d3ea";
/** How far the map can be dragged from its home view, in world units. */
const PAN_LIMITS = { x: [-14, 14], z: [-14, 12] } as const;
/** Zoom is a gentle multiplier on the camera distance: below 1 comes closer, above 1 steps back. */
const ZOOM_LIMITS = [0.65, 1.3] as const;
const ZOOM_STEP = 0.15;

const flag = (color: string): Voxel[] => [
  { x: 1, y: 1, z: 0, color: "#f8f6fd" },
  { x: 1, y: 2, z: 0, color: "#f8f6fd" },
  { x: 1, y: 3, z: 0, color: "#f8f6fd" },
  { x: 2, y: 3, z: 0, color },
  { x: 2, y: 2.4, z: 0, color },
];

/** Kubik's little house where the road starts. */
const house = (): Voxel[] => {
  const voxels: Voxel[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      const wall = x !== 0 || z !== 0;
      if (wall) {
        const isDoor = x === 0 && z === 1;
        voxels.push({ x, y: 1, z, color: isDoor ? "#8a5a3b" : "#fdf4e3" });
        voxels.push({ x, y: 2, z, color: x === 1 && z === 1 ? "#93c5fd" : "#fdf4e3" });
      }
      voxels.push({ x, y: 3, z, color: "#ef6f6c" });
    }
  }
  voxels.push({ x: 0, y: 4, z: -1, color: "#e05a57" }, { x: 0, y: 4, z: 0, color: "#e05a57" }, { x: 0, y: 4, z: 1, color: "#e05a57" });
  return voxels;
};

/** The treasure castle at the end of the road: walls, four towers with flags and a chest at the gate. */
const castle = (): Voxel[] => {
  const voxels: Voxel[] = [];
  const stone = ["#c9c3dc", "#b9b2d0", "#d6d1e6"];
  let toggle = 0;
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      const edge = Math.abs(x) === 2 || Math.abs(z) === 2;
      if (!edge) continue;
      const corner = Math.abs(x) === 2 && Math.abs(z) === 2;
      const gate = z === 2 && x === 0;
      const height = corner ? 5 : 3;
      for (let y = gate ? 3 : 1; y <= height; y++) {
        voxels.push({ x, y, z, color: stone[toggle++ % stone.length] ?? "#c9c3dc" });
      }
      if (corner) {
        voxels.push({ x, y: 6, z, color: "#7c3aed" });
        voxels.push({ x: x + (x > 0 ? 0.6 : -0.6), y: 6.4, z, color: "#a78bfa" });
      }
    }
  }
  voxels.push({ x: 0, y: 1, z: 3, color: "#d97706" }, { x: 0, y: 1.6, z: 3, color: "#fbbf24" });
  return voxels;
};

/** Vertical winter sky: cool blue at the top, snowy lavender-white near the horizon. */
const createSky = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "#7fb0ea");
    gradient.addColorStop(0.6, "#cfe2fa");
    gradient.addColorStop(1, "#f1edff");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 2, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/** Washes an island's blocks towards pale lavender, so it reads as "not open yet". */
const fadeIsland = (island: FloatingIsland, amount: number) => {
  const tint = new THREE.Color(LOCKED_TINT);
  const color = new THREE.Color();
  island.group.traverse((object) => {
    if (!(object instanceof THREE.InstancedMesh)) return;
    for (let index = 0; index < object.count; index++) {
      object.getColorAt(index, color);
      object.setColorAt(index, color.lerp(tint, amount));
    }
    if (object.instanceColor) object.instanceColor.needsUpdate = true;
  });
};

/** Every island on the map is winter: snow on top, frosty below. */
const createSnowyIsland = (...args: Parameters<typeof createIsland>) => {
  const island = createIsland(...args);
  frostIsland(island);
  return island;
};

const buildSlotIsland = (state: SlotState, slot: Point, seed: number) => {
  const island = createSnowyIsland(slot, state === "current" ? 3.3 : 2.8, state === "current" ? 5 : 4, seed, (random) =>
    state === "locked"
      ? [{ x: -1, y: 1, z: 1, color: pick(PALETTE.flower, random) }]
      : [
          ...(state === "done" ? flag("#fbbf24") : []),
          ...(state !== "done" ? buildTree(-2, -1, 2, random) : []),
          { x: -1, y: 1, z: 2, color: pick(PALETTE.flower, random) },
          { x: 2, y: 1, z: -1, color: pick(PALETTE.flower, random) },
        ],
  );
  if (state === "locked") fadeIsland(island, 0.65);
  return island;
};

const PLANK_COLORS = ["#c98a5a", "#b8794c", "#d79a68"];

/** A wooden bridge once the way is open; faint floating stones while it is still locked. */
const buildPath = (from: THREE.Vector3, to: THREE.Vector3, open: boolean) => {
  const length = from.distanceTo(to);
  const count = open ? Math.max(4, Math.round(length / 0.9)) : 4;
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 1) / (count + 1);
    const mesh = new THREE.Mesh(
      open ? new THREE.BoxGeometry(1.6, 0.3, 0.7) : new THREE.BoxGeometry(0.8, 0.45, 0.8),
      new THREE.MeshStandardMaterial({
        color: open ? (PLANK_COLORS[index % PLANK_COLORS.length] ?? "#c98a5a") : LOCKED_TINT,
        roughness: 0.85,
        transparent: !open,
        opacity: open ? 1 : 0.7,
      }),
    );
    mesh.position.lerpVectors(from, to, t);
    if (open) mesh.lookAt(to.x, mesh.position.y, to.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, baseY: mesh.position.y, phase: index * 0.7, bob: open ? 0.04 : 0.15 };
  });
};

/** Frozen waterfall: one long icicle with a few short ones beside it, hanging under an island rim. */
const createIcicles = () => {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: "#a9dcff",
    emissive: "#5fbdf5",
    emissiveIntensity: 0.3,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92,
  });
  const icicle = (x: number, z: number, length: number, width: number) => {
    for (let step = 0; step < length; step++) {
      const size = width * (1 - step / (length + 0.5));
      const piece = new THREE.Mesh(new THREE.BoxGeometry(size, 1, size), material);
      piece.position.set(x, -step - 0.5, z);
      piece.castShadow = true;
      group.add(piece);
    }
  };
  icicle(0, 0, 12, 1.8);
  icicle(-1.8, -0.4, 5, 1);
  icicle(1.7, -0.3, 7, 1.1);
  icicle(-3.2, -1, 3, 0.7);
  icicle(3, -0.8, 4, 0.8);
  return { group, material };
};

type WorldMap3DProps = {
  levels: MapLevel[];
  renderMarker: (level: MapLevel, index: number) => ReactNode;
  className?: string;
  /** Called once the first frame of the scene is on screen. */
  onReady?: () => void;
};

const SignChip = ({ children }: { children: ReactNode }) => (
  <span className="flex items-center gap-1.5 rounded-[14px] border-[3px] border-b-[6px] border-ink/10 bg-surface-card/90 px-3 py-1 font-display text-base font-bold text-ink-muted">
    {children}
  </span>
);

type ZoomButtonProps = { label: string; disabled: boolean; onClick: () => void; children: ReactNode };

const ZoomButton = ({ label, disabled, onClick, children }: ZoomButtonProps) => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className="flex size-14 items-center justify-center rounded-[18px] border-[3px] border-b-[7px] border-ink/15 bg-surface-card text-ink transition-[transform,border-width] hover:brightness-105 focus-visible:shadow-focus focus-visible:outline-none active:translate-y-1 active:border-b-[3px] disabled:opacity-40 disabled:active:translate-y-0 disabled:active:border-b-[7px]"
  >
    {children}
  </button>
);

export const WorldMap3D = ({ levels, renderMarker, className, onReady }: WorldMap3DProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<HTMLOListElement>(null);
  const signsRef = useRef<HTMLDivElement>(null);
  const [supported] = useState(() => (typeof window === "undefined" ? true : hasWebGl()));
  const visibleLevels = levels.slice(0, MAP_MAX_LEVELS);
  const lockedCount = MAP_MAX_LEVELS - visibleLevels.length;
  const levelsKey = visibleLevels.map((level) => `${level.id}:${level.state}`).join("|");
  const zoomByRef = useRef<(step: number) => void>(() => {});
  const [zoomLevel, setZoomLevel] = useState(1);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });
  useEffect(() => {
    if (!supported) onReadyRef.current?.();
  }, [supported]);

  useEffect(() => {
    const container = containerRef.current;
    const markerList = markersRef.current;
    const signList = signsRef.current;
    if (!container || !markerList || !signList || !supported) return;
    const given = levelsKey ? levelsKey.split("|").map((entry) => entry.split(":")[1] as MapLevelState) : [];
    const states: SlotState[] = SLOTS.map((_, index) => given[index] ?? "locked");

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    container.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = createSky();
    scene.fog = new THREE.Fog("#e6edfb", 80, 170);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 260);

    scene.add(new THREE.HemisphereLight("#e6efff", "#dbe4fb", 1.4));
    const sun = new THREE.DirectionalLight("#fff6ea", 2.5);
    sun.position.set(18, 30, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 30, bottom: -30 });
    scene.add(sun);

    const home = createSnowyIsland(HOME, 3, 4, 11, (random) => [...house(), ...buildTree(2, -2, 2, random)]);
    const slotIslands: FloatingIsland[] = states.map((state, index) =>
      buildSlotIsland(state, SLOTS[index] ?? [0, 0, 0], 101 + index * 13),
    );
    const lastDone = given.length > 0 && given.every((state) => state === "done") && states.every((state) => state !== "locked");
    const finish = createSnowyIsland(CASTLE, 4.2, 6, 77, () => castle());
    if (!lastDone) fadeIsland(finish, 0.35);
    const road = [home, ...slotIslands, finish];
    road.forEach((island) => scene.add(island.group));

    // A segment is open when the island it leaves from is home or a finished task.
    const paths = road.slice(1).flatMap((island, index) => {
      const previous = road[index];
      if (!previous) return [];
      const open = index === 0 || states[index - 1] === "done";
      const from = previous.group.position.clone().add(new THREE.Vector3(0, 0.4, 0));
      const to = island.group.position.clone().add(new THREE.Vector3(0, 0.4, 0));
      return buildPath(from, to, open);
    });
    paths.forEach((piece) => scene.add(piece.mesh));

    // Kubik waits where the child should go next: the current island, else the last reached one.
    const kubik = createKubik({ winter: true });
    const currentIndex = states.indexOf("current");
    const lastDoneIndex = states.lastIndexOf("done");
    const kubikIsland = currentIndex >= 0 ? slotIslands[currentIndex] : lastDoneIndex >= 0 ? slotIslands[lastDoneIndex] : home;
    kubik.position.set(0.8, 0.5, 1.4);
    kubik.rotation.y = -0.3;
    kubikIsland?.group.add(kubik);

    // Background islands and a frozen waterfall (big icicles) give the world depth.
    const decor: FloatingIsland[] = [
      createSnowyIsland([-22, 6, -30], 6, 7, 7, (random) => [
        ...buildTree(-3, 0, 4, random),
        ...buildTree(2, -3, 5, random),
        ...buildTree(3, 2, 3, random),
      ]),
      createSnowyIsland([28, 2, -32], 7, 8, 19, (random) => [...buildTree(0, 0, 5, random), ...buildTree(-4, 3, 3, random)]),
      createSnowyIsland([-17, -6, 8], 2.2, 3, 29, (random) => buildTree(0, 0, 2, random)),
      createSnowyIsland([22, 10, -16], 2.8, 4, 31, (random) => buildTree(0, 0, 3, random)),
    ];
    decor.forEach((island) => scene.add(island.group));

    const { group: icicles, material: iceMaterial } = createIcicles();
    icicles.position.set(1, -0.5, 6);
    decor[1]?.group.add(icicles);

    const cloudRandom = createRandom(61);
    const clouds = Array.from({ length: 10 }, (_, index) => {
      const cloud = createCloud(cloudRandom);
      cloud.position.set(-30 + index * 7 + cloudRandom() * 4, 8 + cloudRandom() * 12, -30 + cloudRandom() * 14);
      scene.add(cloud);
      return cloud;
    });
    // A soft sea of clouds below the road, so the islands float above something.
    const seaRandom = createRandom(91);
    const sea = Array.from({ length: 14 }, (_, index) => {
      const cloud = createCloud(seaRandom);
      cloud.scale.setScalar(1.8);
      cloud.position.set(-34 + (index % 7) * 11 + seaRandom() * 4, -14 - seaRandom() * 3, -24 + Math.floor(index / 7) * 22);
      scene.add(cloud);
      return cloud;
    });

    const sparkles = createVoxelMesh(
      Array.from({ length: 16 }, (_, index) => {
        const random = createRandom(300 + index);
        return {
          x: Math.round(random() * 48 - 22),
          y: Math.round(random() * 20 - 6),
          z: Math.round(random() * 20 - 22),
          color: pick(["#ffffff", "#e0f2fe", "#bae6fd", "#c4b5fd"], random),
        };
      }),
    );
    sparkles.scale.setScalar(0.6);
    scene.add(sparkles);

    // Snow falls over the whole area the child can pan to.
    const snow = createSnowfall(900, { min: [-45, -16, -40], max: [50, 34, 30] });
    scene.add(snow.points);

    // Signs: home, castle, then one per locked island (in the order they are rendered below).
    const signAnchors = [home, finish, ...slotIslands.filter((_, index) => states[index] === "locked")];
    const projected = new THREE.Vector3();
    const lift = new THREE.Vector3(0, MARKER_LIFT, 0);

    const pin = (element: HTMLElement, island: FloatingIsland | undefined, extraLift = 0) => {
      if (!island) return;
      const { clientWidth, clientHeight } = container;
      projected.copy(island.group.position).add(lift).add(new THREE.Vector3(0, extraLift, 0)).project(camera);
      const x = ((projected.x + 1) / 2) * clientWidth;
      const y = ((1 - projected.y) / 2) * clientHeight;
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      element.style.visibility = "visible";
    };

    const placeMarkers = () => {
      Array.from(markerList.children).forEach((element, index) => pin(element as HTMLElement, slotIslands[index]));
      Array.from(signList.children).forEach((element, index) =>
        pin(element as HTMLElement, signAnchors[index], index === 1 ? 4 : index === 0 ? 1.5 : -0.5),
      );
    };

    let distance = 58;
    const cameraHome = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    const offset = new THREE.Vector3();
    let zoom = 1;
    let zoomGoal = 1;

    // The child can drag the map (or scroll) to look around; it glides to where they let go.
    const pan = new THREE.Vector2();
    const panGoal = new THREE.Vector2();
    const clampPan = () => {
      panGoal.x = THREE.MathUtils.clamp(panGoal.x, PAN_LIMITS.x[0], PAN_LIMITS.x[1]);
      panGoal.y = THREE.MathUtils.clamp(panGoal.y, PAN_LIMITS.z[0], PAN_LIMITS.z[1]);
    };

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      renderer.setSize(clientWidth, clientHeight, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = clientWidth / clientHeight;
      // Narrow screens step back so the whole road still fits.
      distance = 58 + Math.max(0, 1.7 - camera.aspect) * 34;
      cameraHome.set(CAMERA_TARGET.x, CAMERA_TARGET.y + distance * 0.62, CAMERA_TARGET.z + distance * 0.8);
      camera.updateProjectionMatrix();
    };

    const reduceMotion = prefersReducedMotion();
    const timer = new THREE.Timer();
    let frame = 0;
    let announced = false;

    const renderFrame = () => {
      timer.update();
      const time = reduceMotion ? 0 : timer.getElapsed();
      if (!reduceMotion) snow.update(timer.getDelta(), time);
      [...road, ...decor].forEach((island) => {
        island.group.position.y = island.baseY + Math.sin(time * 0.6 + island.phase) * 0.25;
      });
      paths.forEach((piece) => {
        piece.mesh.position.y = piece.baseY + Math.sin(time * 1.4 + piece.phase) * piece.bob;
      });
      kubik.position.y = 0.5 + Math.abs(Math.sin(time * 2.4)) * 0.35;
      kubik.rotation.y = -0.3 + Math.sin(time * 0.9) * 0.3;
      [...clouds, ...sea].forEach((cloud, index) => {
        cloud.position.x += reduceMotion ? 0 : 0.004 + (index % 5) * 0.0006;
        if (cloud.position.x > 44) cloud.position.x = -36;
      });
      sparkles.rotation.y = Math.sin(time * 0.1) * 0.05;
      iceMaterial.emissiveIntensity = 0.3 + Math.sin(time * 1.5) * 0.12;
      if (reduceMotion) pan.copy(panGoal);
      else pan.lerp(panGoal, 0.12);
      zoom = reduceMotion ? zoomGoal : zoom + (zoomGoal - zoom) * 0.12;
      offset.subVectors(cameraHome, CAMERA_TARGET).multiplyScalar(zoom);
      camera.position.set(
        CAMERA_TARGET.x + offset.x + pan.x + Math.sin(time * 0.12) * 0.8,
        CAMERA_TARGET.y + offset.y,
        CAMERA_TARGET.z + offset.z + pan.y,
      );
      lookAt.set(CAMERA_TARGET.x + pan.x, CAMERA_TARGET.y, CAMERA_TARGET.z + pan.y);
      camera.lookAt(lookAt);
      renderer.render(scene, camera);
      placeMarkers();
      if (!announced && container.clientWidth > 0) {
        announced = true;
        // Wait one more frame so the canvas is actually painted before the loader leaves.
        requestAnimationFrame(() => onReadyRef.current?.());
      }
    };

    const loop = () => {
      renderFrame();
      if (!reduceMotion && document.visibilityState === "visible") frame = requestAnimationFrame(loop);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState === "visible") loop();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      renderFrame();
    });
    resizeObserver.observe(container);
    document.addEventListener("visibilitychange", restart);

    let drag: { x: number; y: number; id: number } | null = null;
    const worldPerPixel = () => (2 * distance * zoom * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / container.clientHeight;
    const afterPan = () => {
      clampPan();
      if (reduceMotion) renderFrame();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target instanceof Element && event.target.closest("a, button"))) return;
      drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
      container.setPointerCapture(event.pointerId);
      container.dataset.dragging = "true";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const scale = worldPerPixel();
      panGoal.x -= (event.clientX - drag.x) * scale;
      panGoal.y -= (event.clientY - drag.y) * scale * 1.4;
      drag = { ...drag, x: event.clientX, y: event.clientY };
      afterPan();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      drag = null;
      delete container.dataset.dragging;
    };
    const zoomBy = (step: number) => {
      zoomGoal = THREE.MathUtils.clamp(zoomGoal + step, ZOOM_LIMITS[0], ZOOM_LIMITS[1]);
      setZoomLevel(zoomGoal);
      if (reduceMotion) renderFrame();
    };
    zoomByRef.current = zoomBy;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      // A trackpad pinch (or Ctrl + wheel) zooms; plain scrolling moves the map.
      if (event.ctrlKey) {
        zoomBy(event.deltaY * 0.01);
        return;
      }
      panGoal.x += event.deltaX * 0.03;
      panGoal.y += event.deltaY * 0.03;
      afterPan();
    };
    // Tabbing to an island brings it into view.
    const onFocusIn = (event: FocusEvent) => {
      const item = event.target instanceof Element ? event.target.closest("li") : null;
      const index = item ? Array.from(markerList.children).indexOf(item) : -1;
      const island = slotIslands[index];
      if (!island) return;
      panGoal.set(island.group.position.x - CAMERA_TARGET.x, island.group.position.z - CAMERA_TARGET.z);
      afterPan();
    };
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);
    container.addEventListener("wheel", onWheel, { passive: false });
    markerList.addEventListener("focusin", onFocusIn);

    resize();
    loop();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", restart);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("wheel", onWheel);
      markerList.removeEventListener("focusin", onFocusIn);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      (scene.background as THREE.Texture | null)?.dispose();
      snow.dispose();
      timer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [supported, levelsKey]);

  if (!supported) {
    return (
      <div className={className}>
        <BlockWorldScene className="absolute inset-0 size-full" />
        <ol aria-label="Карта завдань" className="absolute inset-x-0 top-1/2 flex justify-center gap-8">
          {visibleLevels.map((level, index) => (
            <li key={level.id}>{renderMarker(level, index)}</li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(className, "cursor-grab touch-none select-none data-[dragging=true]:cursor-grabbing")}
    >
      <div ref={signsRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="invisible absolute top-0 left-0 will-change-transform">
          <SignChip>🏠 Старт</SignChip>
        </span>
        <span className="invisible absolute top-0 left-0 will-change-transform">
          <SignChip>🏰 Замок скарбів</SignChip>
        </span>
        {Array.from({ length: lockedCount }, (_, index) => (
          <span key={index} className="invisible absolute top-0 left-0 will-change-transform">
            <SignChip>🔒 Скоро</SignChip>
          </span>
        ))}
      </div>
      <div className="absolute right-5 bottom-20 flex flex-col gap-2">
        <ZoomButton label="Наблизити" disabled={zoomLevel <= ZOOM_LIMITS[0]} onClick={() => zoomByRef.current(-ZOOM_STEP)}>
          <Plus aria-hidden="true" className="size-6" strokeWidth={3} />
        </ZoomButton>
        <ZoomButton label="Віддалити" disabled={zoomLevel >= ZOOM_LIMITS[1]} onClick={() => zoomByRef.current(ZOOM_STEP)}>
          <Minus aria-hidden="true" className="size-6" strokeWidth={3} />
        </ZoomButton>
      </div>
      <p className="pointer-events-none absolute right-5 bottom-5 rounded-full bg-surface-card/85 px-4 py-2 text-base font-bold text-ink">
        <span aria-hidden="true">✋ </span>Тягни карту, щоб роздивитися
      </p>
      <ol ref={markersRef} aria-label="Карта завдань" className="pointer-events-none absolute inset-0">
        {visibleLevels.map((level, index) => (
          <li
            key={level.id}
            className={cn(
              "pointer-events-auto invisible absolute top-0 left-0 will-change-transform",
              level.state === "current" && "z-10",
            )}
          >
            {renderMarker(level, index)}
          </li>
        ))}
      </ol>
    </div>
  );
};
