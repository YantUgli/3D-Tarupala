// Shared NodeIO with every extension this pipeline reads or writes.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
export { MeshoptEncoder, MeshoptDecoder };
export const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
