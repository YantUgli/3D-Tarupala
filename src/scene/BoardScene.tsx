import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  CameraControls,
  ContactShadows,
  Environment,
  GizmoHelper,
  GizmoViewcube,
  Lightformer,
  useGLTF,
} from "@react-three/drei";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Box3, MeshStandardMaterial, Sphere, Vector3, type Material } from "three";
import type { CameraControlsImpl } from "@react-three/drei";
import { COMPONENTS } from "../content/components";
import { buildIndex, type ModelIndex } from "./modelIndex";

export const MODEL_URL = `${import.meta.env.BASE_URL}models/demo-board-layout.glb`;

export type ViewPreset = "front" | "top" | "iso";
export interface ViewApi {
  reset(): void;
  preset(p: ViewPreset): void;
}

interface Props {
  selectedId: string | null;
  hoveredId: string | null;
  onSelect(id: string | null): void;
  onHover(id: string | null, x: number, y: number): void;
  apiRef: { current: ViewApi | null };
  onReady(unclaimed: string[]): void;
}

const MIN_FOCUS_ELEVATION = 0.35; // sin(sudut pandang minimum) saat fokus, supaya tidak menatap datar
const SHELL_IDS = new Set(COMPONENTS.filter((c) => c.id === "bucket").map((c) => c.id));
const DIRECTIONS: Record<ViewPreset, Vector3> = {
  front: new Vector3(0, 0.12, 1).normalize(),
  top: new Vector3(0, 1, 0.001).normalize(),
  iso: new Vector3(-0.7, 0.8, 0.75).normalize(),
};

// Warna sorotan: hijau Tarupala/netral saja (kuning dan merah hanya untuk peringatan).
const HOVER_EMISSIVE = "#3e7a57";

function Model({ selectedId, hoveredId, onSelect, onHover, apiRef, onReady }: Props) {
  const gltf = useGLTF(MODEL_URL, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  const index: ModelIndex = useMemo(() => buildIndex(gltf.scene), [gltf.scene]);
  const controls = useThree((s) => s.controls) as CameraControlsImpl | null;
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);

  useEffect(() => onReady(index.unclaimed), [index, onReady]);

  // ---------- material sementara (sorotan, x-ray); material asli selalu dikembalikan ----------
  const mats = useMemo(() => {
    const ghost = new MeshStandardMaterial({ color: "#8fa89a", transparent: true, opacity: 0.11, depthWrite: false, roughness: 1, metalness: 0 });
    const ghostHover = new MeshStandardMaterial({ color: "#4f8f6c", transparent: true, opacity: 0.4, depthWrite: false, roughness: 1, metalness: 0 });
    const hoverCache = new Map<Material, Material>();
    const hoverOf = (m: Material): Material => {
      let c = hoverCache.get(m);
      if (!c) {
        c = m.clone();
        const s = c as MeshStandardMaterial;
        if (s.emissive) { s.emissive.set(HOVER_EMISSIVE); s.emissiveIntensity = 0.45; }
        hoverCache.set(m, c);
      }
      return c;
    };
    return { ghost, ghostHover, hoverOf };
  }, []);

  useEffect(() => {
    for (const { mesh, id, original } of index.meshes) {
      const dim = selectedId !== null && id !== selectedId;
      const hot = id !== null && id === hoveredId;
      if (dim) mesh.material = hot ? mats.ghostHover : mats.ghost;
      else if (hot && !Array.isArray(original)) mesh.material = mats.hoverOf(original);
      else mesh.material = original;
    }
    invalidate();
  }, [selectedId, hoveredId, index, mats, invalidate]);

  useEffect(
    () => () => {
      for (const { mesh, original } of index.meshes) mesh.material = original;
    },
    [index],
  );

  // ---------- kamera ----------
  const fitPad = (box: Box3) => {
    const s = box.getSize(new Vector3());
    return Math.max(0.012, Math.max(s.x, s.y, s.z) * 0.12);
  };

  const view = useCallback(
    (key: ViewPreset, animate: boolean) => {
      if (!controls) return;
      const dir = DIRECTIONS[key];
      const box = index.whole;
      const c = box.getCenter(new Vector3());
      const s = box.getSize(new Vector3());
      let w: number, h: number, d: number;
      if (key === "front") [w, h, d] = [s.x, s.y, s.z];
      else if (key === "top") [w, h, d] = [s.x, s.z, s.y];
      else { const r = s.length() * 0.78; [w, h, d] = [r, r, 0]; }
      const dist = controls.getDistanceToFitBox(w * 1.08, h * 1.08, d);
      void controls.setLookAt(c.x + dir.x * dist, c.y + dir.y * dist, c.z + dir.z * dist, c.x, c.y, c.z, animate);
    },
    [controls, index],
  );

  useEffect(() => {
    apiRef.current = { reset: () => view("iso", true), preset: (p) => view(p, true) };
    return () => { apiRef.current = null; };
  }, [view, apiRef]);

  // posisi awal tanpa lompatan: dipasang sekali tanpa animasi, sebelum frame pertama
  const started = useRef(false);
  useEffect(() => {
    if (!controls || started.current) return;
    started.current = true;
    const b = index.whole;
    controls.setBoundary(new Box3(new Vector3(b.min.x - 0.1, 0, b.min.z - 0.1), new Vector3(b.max.x + 0.1, b.max.y + 0.05, b.max.z + 0.1)));
    view("iso", false);
  }, [controls, index, view]);

  // terbang ke komponen terpilih (dan sesuaikan ulang bila ukuran kanvas berubah).
  // Sama seperti fitToBox (jarak dari getDistanceToFitBox + padding), tetapi arah pandang dipertahankan:
  // fitToBox bawaan memutar kamera ke sumbu terdekat sehingga komponen sering terlihat dari samping datar.
  useEffect(() => {
    if (!controls || !selectedId) return;
    const box = index.boxes.get(selectedId);
    if (!box) return;
    const center = box.getCenter(new Vector3());
    const radius = box.getBoundingSphere(new Sphere()).radius + fitPad(box);
    const dir = controls.getPosition(new Vector3()).sub(controls.getTarget(new Vector3()));
    if (dir.lengthSq() < 1e-9) dir.set(0.6, 0.7, 0.8);
    dir.normalize();
    if (dir.y < MIN_FOCUS_ELEVATION) {
      dir.y = MIN_FOCUS_ELEVATION;
      const k = Math.hypot(dir.x, dir.z) || 1;
      const h = Math.sqrt(1 - MIN_FOCUS_ELEVATION ** 2);
      dir.x = (dir.x / k) * h;
      dir.z = (dir.z / k) * h;
    }
    const dist = Math.max(controls.minDistance, controls.getDistanceToFitBox(radius * 2, radius * 2, 0));
    void controls.setLookAt(center.x + dir.x * dist, center.y + dir.y * dist, center.z + dir.z * dist, center.x, center.y, center.z, true);
  }, [controls, selectedId, index, size.width, size.height]);

  // ---------- pemilihan ----------
  const pickFrom = (e: ThreeEvent<PointerEvent | MouseEvent>): string | null => {
    const ids: string[] = [];
    for (const hit of e.intersections) {
      const id = index.owner.get(hit.object);
      if (id) ids.push(id);
    }
    if (!ids.length) return null;
    if (selectedId) {
      // x-ray: cangkang (ember) tidak menghalangi bagian lain yang terlihat tembus pandang
      const solid = ids.find((id) => !SHELL_IDS.has(id) || id === selectedId);
      if (solid) return solid;
    }
    return ids[0];
  };

  return (
    <primitive
      object={gltf.scene}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (e.pointerType === "touch") return;
        const id = pickFrom(e);
        e.stopPropagation();
        onHover(id, e.nativeEvent.clientX, e.nativeEvent.clientY);
        e.nativeEvent.target instanceof HTMLElement && (e.nativeEvent.target.style.cursor = id ? "pointer" : "");
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        onHover(null, 0, 0);
        e.nativeEvent.target instanceof HTMLElement && (e.nativeEvent.target.style.cursor = "");
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 4) return; // geseran kamera, bukan klik
        e.stopPropagation();
        const id = pickFrom(e);
        if (id) onSelect(id);
      }}
    />
  );
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 899px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

export function BoardScene(props: Props) {
  const narrow = useNarrow();
  const down = useRef<{ x: number; y: number } | null>(null);
  const controlsRef = useRef<CameraControlsImpl | null>(null);

  return (
    <div
      className="canvas-wrap"
      onPointerDownCapture={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop="demand"
        shadows={false}
        camera={{ fov: 38, near: 0.01, far: 20, position: [-0.7, 0.8, 0.75] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onPointerMissed={(e) => {
          const d = down.current;
          if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
          props.onSelect(null);
        }}
      >
        <color attach="background" args={["#f3ede2"]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[0.8, 1.4, 1.1]} intensity={1.6} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[8, 5, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[-5, 2, -2]} scale={[5, 4, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="ring" intensity={0.8} position={[4, 1, -3]} scale={4} />
        </Environment>
        <CameraControls
          ref={controlsRef}
          makeDefault
          smoothTime={0.35}
          draggingSmoothTime={0.12}
          dollyToCursor
          minDistance={0.05}
          maxDistance={1.8}
          minPolarAngle={0.05}
          maxPolarAngle={Math.PI / 2 - 0.04}
          dollySpeed={0.8}
        />
        <Suspense fallback={null}>
          <Model {...props} />
          <ContactShadows position={[0, 0.0005, 0]} scale={0.9} blur={2.4} far={0.3} opacity={0.35} frames={1} resolution={512} />
        </Suspense>
        <GizmoHelper alignment={narrow ? "top-right" : "bottom-right"} margin={narrow ? [48, 48] : [64, 64]}>
          <GizmoViewcube
            font="600 20px system-ui, sans-serif"
            faces={["Kanan", "Kiri", "Atas", "Bawah", "Depan", "Belakang"]}
            color="#ffffff"
            hoverColor="#d3e6da"
            textColor="#1b2420"
            strokeColor="#ddd3c3"
            opacity={1}
            onClick={(e) => {
              e.stopPropagation();
              const c = controlsRef.current;
              if (!c) return null;
              const obj = e.object;
              const dir = obj.position.lengthSq() > 0 ? obj.position.clone() : (e.face?.normal.clone() ?? new Vector3(0, 0, 1));
              dir.normalize();
              if (Math.abs(dir.y) > 0.99) dir.z += 0.001;
              const t = c.getTarget(new Vector3());
              const dist = c.distance;
              void c.setLookAt(t.x + dir.x * dist, t.y + dir.y * dist, t.z + dir.z * dist, t.x, t.y, t.z, true);
              return null;
            }}
          />
        </GizmoHelper>
      </Canvas>
    </div>
  );
}

useGLTF.preload(MODEL_URL, false, false, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
