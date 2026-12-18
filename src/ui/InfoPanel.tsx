import type { ComponentEntry } from "../content/components";

interface Props {
  entry: ComponentEntry | null;
  onClose(): void;
}

export function InfoPanel({ entry, onClose }: Props) {
  if (!entry) {
    return (
      <div className="info-empty">
        <h2>Pilih sebuah komponen</h2>
        <p>Klik bagian pada model atau pilih dari daftar. Kamera akan terbang ke komponen itu dan penjelasannya muncul di sini.</p>
        <p>Bagian lain dibuat tembus pandang supaya komponen yang ada di dalam ember tetap terlihat.</p>
      </div>
    );
  }
  return (
    <article className="info-card" key={entry.id}>
      <header>
        <div>
          <p className="cat">{entry.category}</p>
          <h2>{entry.title}</h2>
        </div>
        <button type="button" className="close" onClick={onClose} aria-label="Tutup penjelasan">×</button>
      </header>
      <p className="summary">{entry.summary}</p>
      <h3>Untuk apa di Tarupala</h3>
      <p>{entry.role}</p>
      <h3>Rincian</h3>
      <ul>
        {entry.details.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      {entry.specs && (
        <dl className="specs">
          {entry.specs.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
