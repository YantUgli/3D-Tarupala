import { Box3, type Material, type Mesh, type Object3D } from "three";
import { COMPONENTS, matchesEntry } from "../content/components";

/** Hasil pemetaan node GLB -> entri komponen (dihitung sekali setelah GLB dimuat). */
export interface ModelIndex {
  owner: Map<Object3D, string | null>;
  meshes: { mesh: Mesh; id: string | null; original: Material | Material[] }[];
  boxes: Map<string, Box3>;
  whole: Box3;
  /** Nama node teratas yang tidak masuk entri mana pun (tampil, tetapi tidak bisa dipilih). */
  unclaimed: string[];
}

export function buildIndex(root: Object3D): ModelIndex {
  root.updateMatrixWorld(true);
  const owner = new Map<Object3D, string | null>();
  const meshes: ModelIndex["meshes"] = [];
  const boxes = new Map<string, Box3>();
  const whole = new Box3();

  const walk = (o: Object3D, parentPath: string, inherited: string | null) => {
    const path = parentPath ? `${parentPath}/${o.name}` : o.name;
    const id = COMPONENTS.find((e) => matchesEntry(e, path))?.id ?? inherited;
    owner.set(o, id);
    if ((o as Mesh).isMesh) {
      const mesh = o as Mesh;
      meshes.push({ mesh, id, original: mesh.material });
      const b = new Box3().setFromObject(mesh);
      whole.union(b);
      if (id) {
        const cur = boxes.get(id);
        if (cur) cur.union(b);
        else boxes.set(id, b);
      }
    }
    for (const c of o.children) walk(c, path, id);
  };
  for (const c of root.children) walk(c, "", null);

  const unclaimed = root.children.filter((c) => !owner.get(c)).map((c) => c.name);
  return { owner, meshes, boxes, whole, unclaimed };
}
