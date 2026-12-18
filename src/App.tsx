import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COMPONENTS } from "./content/components";
import { BoardScene, type ViewApi, type ViewPreset } from "./scene/BoardScene";
import { ComponentList } from "./ui/ComponentList";
import { InfoPanel } from "./ui/InfoPanel";

const TOUR = COMPONENTS.filter((c) => c.category === "Elektronik");

const PRESETS: { key: ViewPreset; label: string }[] = [
  { key: "front", label: "Depan" },
  { key: "top", label: "Atas" },
  { key: "iso", label: "Iso" },
];

export function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const apiRef = useRef<ViewApi | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => COMPONENTS.find((c) => c.id === selectedId) ?? null, [selectedId]);
  const hovered = useMemo(() => COMPONENTS.find((c) => c.id === hoveredId) ?? null, [hoveredId]);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setListOpen(false);
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      // tur hanya berkeliling Elektronik
      const i = TOUR.findIndex((c) => c.id === selectedId);
      const n = TOUR.length;
      const next = i < 0 ? (dir === 1 ? 0 : n - 1) : (i + dir + n) % n;
      select(TOUR[next].id);
    },
    [selectedId, select],
  );

  const showAll = useCallback(() => {
    setSelectedId(null);
    apiRef.current?.reset();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT") {
        if (e.key === "Escape") t.blur();
        return;
      }
      if (e.key === "Escape") showAll();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showAll, step]);

  const onReady = useCallback(() => setReady(true), []);

  const onHover = useCallback((id: string | null, x: number, y: number) => {
    setHoveredId(id);
    const el = tipRef.current;
    if (el) el.style.transform = `translate(${x + 14}px, ${y + 18}px)`;
  }, []);

  return (
    <div className={`app${selected ? " has-selection" : ""}`}>
      <header className="top">
        <div className="brand">
          <strong>Tarupala</strong>
          <span>Model 3D rancangan papan peragaan</span>
        </div>
        <p className="note">Rancangan di komputer, bukan foto alat jadi.</p>
        <button className="list-toggle" type="button" onClick={() => setListOpen((v) => !v)} aria-expanded={listOpen}>
          Komponen
        </button>
      </header>

      <aside className={`list${listOpen ? " open" : ""}`} aria-label="Daftar komponen">
        <ComponentList selectedId={selectedId} onSelect={select} />
      </aside>

      <main className="stage">
        <BoardScene
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={select}
          onHover={onHover}
          apiRef={apiRef}
          onReady={onReady}
        />
        {!ready && <div className="loading">Memuat model 3D…</div>}
        <div className="toolbar" role="toolbar" aria-label="Navigasi tampilan">
          <div className="group">
            <button type="button" onClick={() => step(-1)} aria-label="Komponen sebelumnya">‹ Sebelumnya</button>
            <button type="button" onClick={() => step(1)} aria-label="Komponen berikutnya">Berikutnya ›</button>
          </div>
          <div className="group">
            {PRESETS.map((p) => (
              <button key={p.key} type="button" onClick={() => { setSelectedId(null); apiRef.current?.preset(p.key); }}>
                {p.label}
              </button>
            ))}
            <button type="button" className="primary" onClick={showAll}>Lihat semua</button>
          </div>
        </div>
        <div ref={tipRef} className={`tip${hovered ? " on" : ""}`} aria-hidden="true">
          {hovered?.title}
        </div>
        <p className="hint">Putar: seret · Zoom: gulir atau cubit · Geser: klik kanan atau dua jari · Esc: lihat semua</p>
      </main>

      <aside className="info" aria-live="polite">
        <InfoPanel entry={selected} onClose={() => select(null)} />
      </aside>
    </div>
  );
}
