// Compare top-level node names and triangle counts of two GLBs.
import { io as sharedIo } from "./_io.mjs";
const [oldF, newF] = process.argv.slice(2);
const io = sharedIo;
async function info(f) {
  const root = (await io.read(f)).getRoot();
  const top = root.listScenes()[0].listChildren().map((n) => n.getName());
  let tris = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives())
    tris += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3;
  return { top, tris: Math.round(tris), nodes: root.listNodes().length };
}
const a = await info(oldF), b = await info(newF);
console.log(`lama: top=${a.top.length} nodes=${a.nodes} tris=${a.tris}`);
console.log(`baru: top=${b.top.length} nodes=${b.nodes} tris=${b.tris}`);
const sa = new Set(a.top), sb = new Set(b.top);
console.log("hanya di lama:", a.top.filter((n) => !sb.has(n)));
console.log("hanya di baru:", b.top.filter((n) => !sa.has(n)));
console.log("daftar baru:", b.top.join(" "));
// Per-node transform and material diff.
async function nodes(f) {
  const m = new Map();
  for (const n of (await io.read(f)).getRoot().listNodes()) {
    const mats = n.getMesh()?.listPrimitives().map((p) => p.getMaterial()?.getName()).join(",") ?? "";
    m.set(n.getName(), JSON.stringify([n.getTranslation(), n.getRotation(), n.getScale()].map((v) => v.map((x) => +x.toFixed(5)))) + "|" + mats);
  }
  return m;
}
const na = await nodes(oldF), nb = await nodes(newF);
const diff = [...nb].filter(([k, v]) => na.get(k) !== v).map(([k]) => k);
console.log("node dengan transform/material berbeda:", diff.length ? diff : "tidak ada");
