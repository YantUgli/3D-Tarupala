// Rasio kontras WCAG untuk pasangan teks/latar yang dipakai di styles.css.
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const P = { primary: "#1f4d3a", fg: "#1b2420", raised: "#2e6a4e", subtle: "#e3ede6", mfg: "#5c574e", bg: "#f3ede2", card: "#ffffff", muted: "#f7f3ec", scrim: "#0b1f15", pmf: "#d3e6da", white: "#ffffff", sprout: "#8dbf5a" };
const pairs = [
  ["teks utama di panel", "fg", "card"], ["teks utama di latar krem", "fg", "bg"], ["teks redup di panel", "mfg", "card"],
  ["teks redup di hover (muted)", "mfg", "muted"], ["teks redup di krem (petunjuk)", "mfg", "bg"],
  ["judul header (putih di primary)", "white", "primary"], ["subjudul header", "pmf", "primary"],
  ["tombol Lihat semua", "white", "primary"], ["hover tombol utama", "white", "raised"], ["tombol Komponen (HP)", "white", "raised"],
  ["item aktif daftar", "primary", "subtle"], ["kategori kartu info (aksen)", "raised", "card"], ["tooltip hover", "white", "scrim"],
  ["ring fokus vs panel (non-teks, >=3)", "raised", "card"], ["garis sprout vs primary (dekoratif)", "sprout", "primary"],
];
for (const [n, a, b] of pairs) { const r = ratio(P[a], P[b]); console.log(r.toFixed(2).padStart(6), r >= 4.5 ? "ok  " : r >= 3 ? "3:1 " : "GAGAL", n, `${P[a]} / ${P[b]}`); }
