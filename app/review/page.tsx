import { existsSync } from 'node:fs';
import { notFound } from 'next/navigation';
import { HOUSES } from '@/config/houses';
import { FacadeDrawing } from '@/components/FacadeDrawing';

export const dynamic = 'force-dynamic';

/** Development only: every façade sketch next to its Street View image, doubtful ones first. */
export default function ReviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const sorted = [...HOUSES].sort((a, b) => Number(b.needsCheck) - Number(a.needsCheck) || a.order - b.order);
  return (
    <main style={{ maxWidth: 1200 }}>
      <h1>Gevels nakijken</h1>
      <p className="muted">
        {HOUSES.filter((h) => h.needsCheck).length} na te kijken bovenaan. Correcties: data/measurements/*.json, daarna node scripts/build-houses.ts.
      </p>
      {sorted.map((h) => (
        <section key={h.id} className="card">
          <h2>
            Nr {h.numbers.join(', ')} {h.needsCheck ? <span className="badge badge-warn">nakijken</span> : null}{' '}
            <span className="badge">{h.confidence}</span>
          </h2>
          <div className="grid-2">
            {existsSync(`data/streetview/${h.id}.jpg`) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/review/img/${h.id}.jpg`} alt={`Street View nr ${h.id}`} style={{ width: '100%', borderRadius: 12 }} />
            ) : (
              <p>Geen beeld</p>
            )}
            <div>
              <FacadeDrawing house={h} />
              <p style={{ marginTop: 8 }}>
                {h.facadeWidthM.toFixed(1)} m breed · {h.windows.length} ramen · {h.doors.map((d) => d.type).join(', ') || 'geen deur'} ·{' '}
                <strong>{h.estimate.neededLitM} m</strong> → {h.advice.map((a) => `${a.qty}× ${a.sku}`).join(' + ')}
              </p>
              <p className="muted">{h.notes}</p>
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
