import Link from 'next/link';
import { HOUSES } from '@/config/houses';
import { ORDERED_ELSEWHERE, orderedElsewhereMetres } from '@/config/orderedElsewhere';
import { SETTINGS, isOrderingOpen } from '@/config/settings';
import { Street } from '@/components/Street';
import { db } from '@/lib/db';
import { litMetres } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: { searchParams: Promise<{ geannuleerd?: string }> }) {
  const [orders, params] = await Promise.all([db.publicOrders(), searchParams]);
  const litHouseIds = new Set([...orders.map((o) => o.house_id), ...ORDERED_ELSEWHERE]);
  const metres = orders.reduce((s, o) => s + litMetres(o.items), 0) + orderedElsewhereMetres();
  const odd = HOUSES.filter((h) => h.side === 'odd');
  const even = HOUSES.filter((h) => h.side === 'even');

  return (
    <main>
      <h1>{SETTINGS.title}</h1>
      <p>
        We hangen samen kerstlichtjes langs de vensterbanken en rond de ramen en deuren, zodat de hele straat één lange lichtjesketting wordt. Per
        huis is op voorhand berekend hoeveel meter je nodig hebt. Kies je huisnummer, bestel, en schrijf het bedrag over: één buur plaatst daarna
        de grote bestelling bij 123led.
      </p>
      {SETTINGS.organizerName ? (
        <p className="muted">
          De bestelling wordt geregeld door {SETTINGS.organizerName}
          {SETTINGS.organizerContact ? <> ({SETTINGS.organizerContact})</> : null}. Vragen? Stuur gerust een berichtje.
        </p>
      ) : null}
      {params.geannuleerd ? <p className="notice">Je bestelling is geannuleerd.</p> : null}
      {!isOrderingOpen() ? <p className="notice">Bestellen is afgesloten.</p> : null}
      {SETTINGS.orderDeadline ? <p className="muted">Bestellen kan tot en met {new Date(SETTINGS.orderDeadline).toLocaleDateString('nl-BE')}.</p> : null}

      <div className="stats">
        <div className="stat">
          <strong>{litHouseIds.size}</strong> huizen doen mee
        </div>
        <div className="stat">
          <strong>{metres} m</strong> lichtjes in de straat
        </div>
        <div className="stat">
          <strong>{HOUSES.length}</strong> gevels in de straat
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Kies je huis</h2>
          <h3 className="muted">Oneven kant</h3>
          <HouseList houses={odd} litHouseIds={litHouseIds} />
          <h3 className="muted">Even kant</h3>
          <HouseList houses={even} litHouseIds={litHouseIds} />
        </section>
        <section className="card">
          <h2>De straat</h2>
          <p className="muted">Nummer 1 bovenaan, oneven links, even rechts. Wie besteld heeft, licht op.</p>
          <Street houses={HOUSES} litHouseIds={litHouseIds} />
        </section>
      </div>
    </main>
  );
}

function HouseList({ houses, litHouseIds }: { houses: typeof HOUSES; litHouseIds: Set<string> }) {
  const sorted = [...houses].sort((a, b) => Number.parseInt(a.numbers[0], 10) - Number.parseInt(b.numbers[0], 10));
  return (
    <ul className="house-list">
      {sorted.map((h) => (
        <li key={h.id}>
          <Link href={`/huis/${encodeURIComponent(h.numbers[0])}`} className={litHouseIds.has(h.id) ? 'lit' : undefined}>
            {h.numbers.join(' · ')}
          </Link>
        </li>
      ))}
    </ul>
  );
}
