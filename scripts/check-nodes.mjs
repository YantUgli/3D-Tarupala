// Verify that every nodeMatch in src/content/components.ts finds >= 1 node in the web GLB,
// that all node names survived optimization, and list nodes not claimed by any entry.
// Usage: node scripts/check-nodes.mjs [glb]   (Node >= 22.18 strips TS types natively)
import { io } from "./_io.mjs";
import { COMPONENTS, matchesEntry } from "../src/content/components.ts";

const file = process.argv[2] ?? "public/models/demo-board-layout.glb";
const root = (await io.read(file)).getRoot();
const scene = root.listScenes()[0];

const paths = []; // {path, name, depth}
const walk = (n, prefix) => {
  const p = prefix ? `${prefix}/${n.getName()}` : n.getName();
  paths.push({ path: p, name: n.getName(), hasMesh: !!n.getMesh() });
  for (const c of n.listChildren()) walk(c, p);
};
for (const n of scene.listChildren()) walk(n, "");

const hit = matchesEntry;
let bad = 0;
const rows = [];
const claimed = new Set();
for (const e of COMPONENTS) {
  const found = paths.filter((x) => hit(e, x.path));
  found.forEach((f) => claimed.add(f.path));
  rows.push([e.id, found.length, found.map((f) => f.path).join(" ").slice(0, 70)]);
  if (found.length === 0) bad++;
  if (Array.isArray(e.nodeMatch)) for (const s of e.nodeMatch) if (typeof s === "string" && !paths.some((x) => x.path === s)) { console.log("TIDAK DITEMUKAN:", e.id, s); bad++; }
}
console.log("id".padEnd(14), "node".padEnd(5), "contoh");
for (const [id, n, ex] of rows) console.log(id.padEnd(14), String(n).padEnd(5), ex);

// Unclaimed top-level nodes that carry geometry in their subtree (not selectable).
const topLevel = scene.listChildren().map((n) => n.getName());
const covered = (top) => claimed.has(top) || [...claimed].some((c) => c.startsWith(top + "/"));
const unclaimed = topLevel.filter((t) => !covered(t));
console.log(`node teratas: ${topLevel.length}; tidak masuk entri mana pun: ${unclaimed.length}`, unclaimed);
console.log(`total jalur node: ${paths.length}; entri: ${COMPONENTS.length}`);
process.exit(bad ? 1 : 0);
