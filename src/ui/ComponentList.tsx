import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, COMPONENTS, type Category } from "../content/components";

interface Props {
  selectedId: string | null;
  onSelect(id: string): void;
}

export function ComponentList({ selectedId, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  // Elektronik selalu terbuka; kategori lain terlipat, kecuali dibuka pengguna, ada pencarian, atau item terpilih di dalamnya.
  const [opened, setOpened] = useState<Set<Category>>(new Set());
  useEffect(() => {
    const cat = COMPONENTS.find((c) => c.id === selectedId)?.category;
    if (cat) setOpened((prev) => (prev.has(cat) ? prev : new Set(prev).add(cat)));
  }, [selectedId]);
  const setOpen = (cat: Category, open: boolean) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (open) next.add(cat); else next.delete(cat);
      return next;
    });

  const groups = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        cat,
        items: COMPONENTS.filter(
          (c) =>
            c.category === cat &&
            (!q || [c.title, c.category, c.summary, ...c.details].join(" ").toLowerCase().includes(q)),
        ),
      })).filter((g) => g.items.length),
    [q],
  );

  return (
    <div className="list-inner">
      <label className="search">
        <span className="sr-only">Cari komponen</span>
        <input
          type="search"
          placeholder="Cari komponen, pin, atau kata kunci"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <nav>
        {groups.map(({ cat, items }) => {
          const list = (
            <ul>
              {items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={c.id === selectedId ? "active" : ""}
                    aria-current={c.id === selectedId ? "true" : undefined}
                    onClick={() => onSelect(c.id)}
                  >
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
          );
          if (cat === "Elektronik") {
            return (
              <section key={cat}>
                <h2>{cat}</h2>
                {list}
              </section>
            );
          }
          const total = COMPONENTS.filter((c) => c.category === cat).length;
          return (
            <details
              key={cat}
              open={!!q || opened.has(cat)}
              onToggle={(e) => { if (!q) setOpen(cat, e.currentTarget.open); }}
            >
              <summary>
                {cat}
                <span className="count">{q ? `${items.length} dari ${total}` : total}</span>
              </summary>
              {list}
            </details>
          );
        })}
        {groups.length === 0 && <p className="empty">Tidak ada komponen yang cocok.</p>}
      </nav>
      <p className="credit">
        Model papan berlisensi{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
        NodeMCU ESP-32S dan AJ-SR04M memakai komponen dari{" "}
        <a href="https://gitlab.com/kicad/libraries/kicad-packages3D" target="_blank" rel="noreferrer">pustaka 3D KiCad</a>{" "}
        (KiCad Libraries contributors), diubah dan dirakit ulang.
      </p>
    </div>
  );
}
