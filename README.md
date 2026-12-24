# 3D Tarupala

Penjelajah 3D untuk papan peragaan Tarupala (model `demo-board-layout`). Komponen bisa dipilih: kamera akan fokus ke komponen itu dan panel penjelasan menampilkan fungsinya. Dibuat dengan Vite, React 19, React Three Fiber, dan drei.

Model ada di `public/models/demo-board-layout.glb`. File ini hasil ekspor dari Blender, lalu dioptimasi dengan meshopt tanpa menggabungkan mesh, jadi nama node tetap ada. Penjelasan komponen ada di `src/content/components.ts`.

## Jalankan

```
pnpm install
pnpm dev                       # http://localhost:5180
pnpm build && pnpm preview     # http://localhost:4180
pnpm typecheck
```

## Perbarui model

```
# 1. ekspor GLB mentah dari .blend (Blender headless), mis. ke demo-board-layout.from-blend.glb
# 2. optimasi untuk web (dedup + weld + meshopt; nama node dijaga)
pnpm glb:optimize <path>/demo-board-layout.from-blend.glb public/models/demo-board-layout.glb
# 3. cek: setiap nodeMatch di src/content/components.ts menemukan node
pnpm glb:check
```

## Deploy ke Vercel

Impor repo ini di Vercel (Add New Project). Framework Vite akan terdeteksi, dan `vercel.json` sudah mengatur build (`pnpm build`, keluaran `dist`) serta header cache untuk `/models/*`. Tidak perlu variabel lingkungan, dan tidak ada unduhan dari CDN.

## Lisensi pihak ketiga

Font Plus Jakarta Sans memakai SIL Open Font License 1.1 (`public/fonts/OFL.txt`).

Model `public/models/demo-board-layout.glb` berlisensi [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). NodeMCU ESP-32S dan AJ-SR04M di dalamnya memakai komponen dari [pustaka 3D KiCad](https://gitlab.com/kicad/libraries/kicad-packages3D) karya KiCad Libraries contributors, yang diubah dan dirakit ulang. Kalau model ini dibagikan ulang, sertakan atribusi tersebut dan pakai lisensi yang sama.
