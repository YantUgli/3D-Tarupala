// Print world bounding box per top-level node (units as stored in the GLB).
import { io as sharedIo } from "./_io.mjs";
import { getBounds } from "@gltf-transform/functions";
const doc = await sharedIo.read(process.argv[2]);
for (const n of doc.getRoot().listScenes()[0].listChildren()) {
  const b = getBounds(n);
  const f = (v) => v.map((x) => x.toFixed(3)).join(",");
  console.log(n.getName().padEnd(34), "min", f(b.min), "max", f(b.max), "children", n.listChildren().map((c) => c.getName()).join("|"));
}
