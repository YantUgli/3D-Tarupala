// Peta komponen: kelompok node GLB -> penjelasan (Bahasa Indonesia).
// Fakta diambil dari repo: blender/generators/demo-board-layout.json, dan dari repo tarupala
// (firmware/README.md, firmware/include/board_pins.h, docs/08, usulan F01 18 Des 2026).
// Tidak ada klaim hasil panen atau persentase; model ini rancangan, bukan foto alat jadi.

export type Category = "Elektronik" | "Kabel jumper" | "Peraga";

export interface ComponentEntry {
  id: string;
  title: string;
  category: Category;
  /**
   * Cocokkan jalur node: "induk/anak" (tanpa spasi). String = sama persis, RegExp = diuji pada jalur.
   * Node yang cocok membawa seluruh anaknya; kecocokan yang lebih dalam menang.
   */
  nodeMatch: (string | RegExp)[] | RegExp;
  summary: string;
  role: string;
  details: string[];
  specs?: [label: string, value: string][];
}

/** Apakah jalur node (mis. "asset_aj-sr04m/probe") cocok dengan entri ini. */
export function matchesEntry(entry: ComponentEntry, path: string): boolean {
  const m = entry.nodeMatch;
  const list = Array.isArray(m) ? m : [m];
  return list.some((x) => (typeof x === "string" ? x === path : x.test(path)));
}

export const CATEGORIES: Category[] = ["Elektronik", "Kabel jumper", "Peraga"];

export const COMPONENTS: ComponentEntry[] = [
  {
    id: "nodemcu",
    title: "NodeMCU ESP-32S",
    category: "Elektronik",
    nodeMatch: ["asset_nodemcu-esp32s"],
    summary: "Papan mikrokontroler ESP32 (NodeMCU ESP-32S v1.1) yang menjadi otak Skema Satu Papan.",
    role: "Membaca ketiga sensor, menghitung kumbang dan tekanan tombol hujan, lalu mengirim payload ke server Tarupala lewat Wi-Fi.",
    details: [
      "Satu papan membawa tiga sensor: E18-D80NK (ir1, GPIO27), tombol IO0 (btn1, GPIO0), dan AJ-SR04M (us1, TRIG GPIO26, ECHO GPIO25).",
      "Chip USB CP2102. Port USB dipakai untuk daya dan mengunggah firmware.",
      "Pin di sebelah 5V pada papan ini adalah CMD (jalur flash), bukan GND. Pakai GND di antara P12 dan P13.",
      "Data dikirim ke POST /api/v1/ingest dengan identitas perangkat TRP-D01.",
    ],
    specs: [
      ["Papan", "NodeMCU ESP-32S v1.1"],
      ["Sensor IR (ir1)", "GPIO27, INPUT_PULLUP, aktif LOW"],
      ["Tombol hujan (btn1)", "GPIO0 (tombol IO0)"],
      ["Ultrasonik (us1)", "TRIG GPIO26, ECHO GPIO25"],
    ],
  },
  {
    id: "aj-board",
    title: "AJ-SR04M (papan modul)",
    category: "Elektronik",
    nodeMatch: ["asset_aj-sr04m/board", "prop_aj_riser_1", "prop_aj_riser_2"],
    summary: "Papan pengendali sensor jarak ultrasonik AJ-SR04M (mode TRIG/ECHO), diganjal dua riser.",
    role: "Mengirim pulsa lewat probe dan mengukur waktu pantulnya. Hasilnya dibaca papan sebagai jarak ke permukaan air.",
    details: [
      "Modul ini diberi daya 3V3 dari papan NodeMCU (ke pin \"5V\" modul), bukan 5 V.",
      "ECHO langsung ke GPIO25 tanpa pembagi tegangan. Itu aman hanya karena daya 3V3. Jangan pernah memberi modul ini 5 V selama ECHO tersambung langsung.",
      "Empat jumper menghubungkan modul: VCC, TRIG, ECHO, dan GND.",
    ],
    specs: [
      ["Tegangan modul", "3 sampai 5,5 V (di sini: 3V3)"],
      ["Mode", "TRIG / ECHO"],
    ],
  },
  {
    id: "aj-probe",
    title: "Probe AJ-SR04M dan kabelnya",
    category: "Elektronik",
    nodeMatch: ["asset_aj-sr04m/probe", "wire_aj_probe_cable", "prop_aj_plug"],
    summary: "Kepala sensor tahan air yang dipasang menghadap ke bawah di atas ember, dengan kabel ke papan modul.",
    role: "Mengukur jarak dari probe ke permukaan air. Server mengubah jarak itu menjadi kedalaman dengan mengurangi offset sensor.",
    details: [
      "Probe dijepit di rak triplek di puncak panel tegak, 300 mm di atas bibir ember pada model ini.",
      "Ada zona buta: benda yang terlalu dekat tidak terbaca. Tata letak model memakai zona buta 200 mm.",
      "Hasil uji di bangku: jarak sekitar 30 cm stabil dalam kira-kira 0,5 cm; pada sekitar 130 cm bacaan berselisih 20 sampai 30 cm. Karena itu jarak probe ke air sebaiknya dijaga dekat.",
      "Setelah penyangga jadi, offset sensor perlu dikalibrasi.",
    ],
    specs: [["Kabel probe di model", "2500 mm"]],
  },
  {
    id: "e18",
    title: "E18-D80NK dan kabel intinya",
    category: "Elektronik",
    nodeMatch: ["asset_e18-d80nk", /^(wire|head|tip)_3_/],
    summary: "Sensor inframerah pemantul. Dipasang di pelat samping corong supaya sinarnya melintang tepat di bawah lubang corong.",
    role: "Setiap kali ada benda memotong sinar, sinyalnya turun ke LOW dan firmware menambah satu hitungan (catch_total).",
    details: [
      "Kabel 3 inti: cokelat = 5 V (ke rel +, jumper 3), biru = GND (ke rel -), hitam = sinyal (ke kolom 3, lalu jumper 4 ke GPIO27).",
      "Kabel hitam terukur 0 V saat diam dan saat mendeteksi (open collector), jadi aman langsung ke GPIO27.",
      "Firmware mengunci hitungan sekitar 300 ms agar satu benda tidak terhitung berkali-kali.",
      "Jangkauan diatur dengan potensiometer di belakang sensor, supaya dinding ember seberang tidak ikut terdeteksi.",
    ],
    specs: [
      ["Sinyal", "ir1, aktif LOW, GPIO27"],
      ["Jangkauan deteksi (parameter model)", "30 sampai 800 mm"],
      ["Daya", "5V papan"],
    ],
  },
  {
    id: "breadboard",
    title: "Breadboard 830 lubang",
    category: "Elektronik",
    nodeMatch: ["asset_breadboard-830"],
    summary: "Papan percobaan tanpa solder berisi 830 lubang, dengan dua rel daya di tiap sisi.",
    role: "Menjadi titik sambung antara papan, E18-D80NK, dan AJ-SR04M, sekaligus membagi 5 V dan GND lewat rel daya.",
    details: [
      "Papan NodeMCU tidak ditancapkan ke breadboard; hubungannya lewat jumper.",
      "Rel dalam (dekat baris a) dipakai sebagai +, rel luar sebagai -.",
      "Kolom 3 membawa sinyal E18, kolom 5 TRIG, kolom 7 daya 3V3, kolom 9 ECHO.",
    ],
    specs: [["Lubang", "830"]],
  },
  {
    id: "usb",
    title: "Kabel USB A ke C",
    category: "Elektronik",
    nodeMatch: ["asset_usb-cable-a-to-c", "wire_usb_cable"],
    summary: "Kabel USB dari sumber daya (laptop atau adaptor) ke port USB papan NodeMCU.",
    role: "Memberi daya ke seluruh rangkaian dan menjadi jalur Serial untuk mengunggah firmware serta memantau keluarannya.",
    details: [
      "Sensor E18-D80NK mengambil 5 V dari papan, yang berasal dari kabel ini.",
      "Port CP2102 muncul sebagai /dev/ttyUSB0 di Linux saat firmware diunggah.",
    ],
  },
  {
    id: "jumper-1",
    title: "Jumper 1: 5V ke rel +",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_1_/,
    summary: "Kabel hijau dari pin 5V NodeMCU ke rel + breadboard (lubang ke-2).",
    role: "Membawa 5 V dari papan ke rel daya. Dari rel ini kabel cokelat E18-D80NK mendapat daya.",
    details: ["Jalur: NodeMCU 5V, rel + posisi 2."],
  },
  {
    id: "jumper-2",
    title: "Jumper 2: GND ke rel -",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_2_/,
    summary: "Kabel biru dari pin GND NodeMCU ke rel - breadboard (lubang ke-1).",
    role: "Menyatukan GND papan dengan rel -, sehingga E18-D80NK dan AJ-SR04M memakai GND yang sama dengan papan.",
    details: ["Jalur: NodeMCU GND, rel - posisi 1.", "Semua GND harus disatukan agar sinyal terbaca benar."],
  },
  {
    id: "jumper-4",
    title: "Jumper 4: sinyal E18 ke P27",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_4_/,
    summary: "Kabel hijau tua dari lubang 3a breadboard ke pin P27 (GPIO27) NodeMCU.",
    role: "Meneruskan sinyal E18-D80NK (kabel hitam, masuk di lubang 3e, satu kolom dengan 3a) ke pin hitung ir1.",
    details: ["Jalur: kolom 3 (3a) ke NodeMCU P27.", "GPIO27 dipasang INPUT_PULLUP; hitungan terjadi pada sisi turun ke LOW."],
  },
  {
    id: "jumper-5",
    title: "Jumper 5: 3V3 ke kolom 7",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_5_/,
    summary: "Kabel oranye dari pin 3V3 NodeMCU ke lubang 7a breadboard.",
    role: "Menyalurkan daya 3,3 V ke kolom 7, tempat VCC modul AJ-SR04M tersambung (jumper 6).",
    details: ["Jalur: NodeMCU 3V3 ke 7a.", "Daya 3V3 inilah yang membuat ECHO modul aman langsung ke GPIO25."],
  },
  {
    id: "jumper-6",
    title: "Jumper 6: VCC AJ-SR04M ke kolom 7",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_6_/,
    summary: "Kabel abu-abu dari pin VCC modul AJ-SR04M ke lubang 7e breadboard.",
    role: "Memberi daya modul ultrasonik dari kolom 7 (3V3).",
    details: ["Jalur: AJ-SR04M VCC ke 7e (satu kolom dengan 7a milik jumper 5)."],
  },
  {
    id: "jumper-7",
    title: "Jumper 7a dan 7b: TRIG ke P26",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_7[ab]_/,
    summary: "Dua kabel putih: TRIG modul ke lubang 5e (7a), lalu lubang 5a ke pin P26 NodeMCU (7b).",
    role: "Menyalurkan pulsa TRIG dari papan ke modul AJ-SR04M untuk memulai satu pengukuran jarak.",
    details: ["Jalur: P26 ke 5a, kolom 5, 5e ke AJ-SR04M TRIG.", "GPIO26 adalah keluaran (OUTPUT)."],
  },
  {
    id: "jumper-8",
    title: "Jumper 8a dan 8b: ECHO ke P25",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_8[ab]_/,
    summary: "Dua kabel: ECHO modul ke lubang 9e (8a, hijau), lalu lubang 9a ke pin P25 NodeMCU (8b, ungu).",
    role: "Membawa pulsa pantulan ECHO ke papan agar lamanya diukur dan diubah menjadi jarak.",
    details: [
      "Jalur: AJ-SR04M ECHO ke 9e, kolom 9, 9a ke P25.",
      "Langsung tanpa pembagi tegangan, hanya karena modul diberi daya 3V3.",
    ],
  },
  {
    id: "jumper-9",
    title: "Jumper 9: GND AJ-SR04M ke rel -",
    category: "Kabel jumper",
    nodeMatch: /^(wire|head)_9_/,
    summary: "Kabel kuning dari pin GND modul AJ-SR04M ke rel - breadboard (lubang ke-10).",
    role: "Menyatukan GND modul ultrasonik dengan GND papan lewat rel -.",
    details: ["Jalur: AJ-SR04M GND ke rel - posisi 10.", "Warna kabel hanya penanda sambungan, bukan peringatan."],
  },
  {
    id: "bucket",
    title: "Ember peraga",
    category: "Peraga",
    nodeMatch: ["prop_bucket"],
    summary: "Ember biru berisi air untuk memperagakan pembacaan tinggi muka air.",
    role: "Menjadi wadah air yang dibaca probe dari atas, sehingga kuning dan merah bisa diperagakan dengan menurunkan air.",
    details: ["Ukuran di model: diameter bibir 260 mm, tinggi 140 mm.", "Ini ember peraga, bukan model sumur pantau lapangan."],
    specs: [["Diameter bibir", "260 mm"], ["Tinggi", "140 mm"]],
  },
  {
    id: "levels",
    title: "Penanda level dan air",
    category: "Peraga",
    nodeMatch: ["mark_yellow_level", "mark_red_level", "prop_water"],
    summary: "Dua cincin penanda di dinding dalam ember dan air setinggi 100 mm.",
    role: "Cincin menunjukkan di mana permukaan air melewati ambang kedalaman peringatan Kuning (350 mm dari probe) dan Merah (400 mm dari probe).",
    details: [
      "Air di model setinggi 100 mm, kira-kira 340 mm dari probe: masih di atas cincin kuning (350 mm), jadi belum melewati ambang.",
      "Cincin berwarna kuning dan merah karena ia menandai ambang peringatan; di halaman ini, sorotan pilihan memakai hijau.",
    ],
    specs: [["Cincin kuning", "350 mm dari probe"], ["Cincin merah", "400 mm dari probe"], ["Tinggi air", "100 mm"]],
  },
  {
    id: "lid",
    title: "Papan triplek (tutup, panel, rak)",
    category: "Peraga",
    nodeMatch: ["prop_lid_board", "prop_funnel_plate", "prop_e18_plate", "prop_probe_panel", "prop_probe_shelf"],
    summary: "Triplek setengah tutup di bibir ember, ditambah pelat penahan corong dan E18, panel tegak, dan rak kecil.",
    role: "Menjadi alas rangkaian elektronik dan menahan probe tepat di atas ember.",
    details: [
      "Tutup menopang NodeMCU, breadboard, dan E18-D80NK di atas ember.",
      "Panel tegak (96 x 350 x 9 mm) membawa rak kecil di puncak, tempat probe digantung menghadap ke bawah.",
    ],
  },
  {
    id: "brackets",
    title: "Siku, ganjal, dan pemegang probe",
    category: "Peraga",
    nodeMatch: [
      "prop_bracket_funnel_1", "prop_bracket_funnel_2", "prop_bracket_panel_1", "prop_bracket_panel_2",
      "prop_bracket_shelf_1", "prop_bracket_shelf_2", "prop_nodemcu_riser", "prop_probe_holder",
    ],
    summary: "Siku penyambung triplek, ganjal di bawah NodeMCU, dan kerah-tali penjepit probe.",
    role: "Menjaga panel, corong, dan rak tetap tegak, mengangkat papan NodeMCU dari alas, dan menahan probe pada posisinya.",
    details: ["Ganjal NodeMCU setinggi 30 mm.", "Kerah penjepit probe setinggi 12 mm dengan tali selebar 14 mm."],
  },
  {
    id: "funnel",
    title: "Corong, sinar IR, dan kumbang contoh",
    category: "Peraga",
    nodeMatch: ["prop_funnel", "guide_ir_beam", "prop_beetle_funnel", "prop_beetle_beam"],
    summary: "Corong tempat kumbang masuk, garis penanda sinar inframerah, dan dua bola cokelat sebagai kumbang contoh.",
    role: "Kumbang yang jatuh lewat leher corong memotong sinar E18-D80NK sehingga terhitung.",
    details: [
      "Corong: diameter atas 90 mm, bawah 25 mm, tinggi 80 mm.",
      "Lubang bawah corong sekitar 8 mm di atas sinar. Garis sinar hanya penanda visual (diameter 1,5 mm di model).",
      "Bola cokelat hanya penanda posisi, bukan model kumbang sebenarnya.",
    ],
  },
  {
    id: "label",
    title: "Label hujan dan penunjuk IO0",
    category: "Peraga",
    nodeMatch: ["label_rain", "guide_io0"],
    summary: "Kertas label \"HUJAN: tekan IO0 5x = 1 mm\" dan panah penunjuk ke tombol IO0 di papan.",
    role: "Mengingatkan presenter cara memperagakan penakar hujan: tombol IO0 di papan dipakai sebagai pengganti penakar.",
    details: [
      "Setiap lima kali tekan dihitung sebagai 1 mm hujan (0,2 mm per tekan).",
      "Tekan IO0 saat program sudah berjalan, jangan saat papan baru dinyalakan atau di-reset, karena papan akan masuk mode unggah.",
    ],
  },
];
