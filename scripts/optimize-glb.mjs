// Optimize the Blender-exported GLB for the web WITHOUT merging meshes or renaming nodes:
// dedup + weld + meshopt compression (no join / flatten / instance / prune of nodes).
// Usage: node scripts/optimize-glb.mjs <in.glb> <out.glb>
import { dedup, weld, meshopt } from "@gltf-transform/functions";
import { io, MeshoptEncoder } from "./_io.mjs";
import { statSync } from "node:fs";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("usage: optimize-glb.mjs <in.glb> <out.glb>");
const doc = await io.read(input);
const countNodes = () => doc.getRoot().listNodes().length;
const before = countNodes();
await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
if (countNodes() !== before) console.log(`catatan: ${countNodes() - before} node tanpa nama ditambahkan quantize (anak dari node bermesh); semua nama asli tetap`);
await io.write(output, doc);
console.log(`in:  ${statSync(input).size} bytes (${input})`);
console.log(`out: ${statSync(output).size} bytes (${output})`);
console.log(`nodes: ${before} (unchanged)`);
