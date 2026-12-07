import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MARGIN } from '@/config/estimate';
import { houseByNumber } from '@/config/houses';
import { isOrderedElsewhere } from '@/config/orderedElsewhere';
import { isOrderingOpen } from '@/config/settings';
import { FacadeDrawing } from '@/components/FacadeDrawing';
import { MyOrderLink } from '@/components/MyOrderLink';
import { OrderForm } from '@/components/OrderForm';
import { ReportForm } from '@/components/ReportForm';
import { StreetViewPhoto } from '@/components/StreetViewPhoto';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const DOOR_LABEL = { deur: 'deur', poort: 'poort', garage: 'garagepoort' } as const;

export default async function HousePage({ params }: { params: Promise<{ nr: string }> }) {
  const { nr } = await params;
  const number = decodeURIComponent(nr);
  const house = houseByNumber(number);
  if (!house) notFound();
  const orders = await db.publicOrders();
  const isOrdered = orders.some((o) => o.house_id === house.id);
  const e = house.estimate;
  const label = house.numbers.join(', ');

  return (
    <main>
      <p>
        <Link href="/">← Terug naar de straat</Link>
      </p>
      <h1>Nummer {label}</h1>
      {house.needsCheck ? (
        <p className="notice">
          Deze gevel was op Street View moeilijk te zien. De schatting kan ernaast zitten: kijk ze na en laat het weten als ze niet klopt.
        </p>
      ) : null}

      <section className="card">
        <h2>Je gevel</h2>
        <div className="grid-2">
          <StreetViewPhoto house={house} />
          <FacadeDrawing house={house} />
        </div>
        <p className="muted" style={{ marginTop: 8 }}>
          Schets van het gelijkvloers ({house.facadeWidthM.toFixed(1)} m breed), opgemeten op Street View
          {house.streetviewDate ? ` (opname ${house.streetviewDate})` : ''} en het kadaster. De ramen staan schematisch, niet op hun exacte plek.
        </p>
        <ul>
          <li>
            {house.windows.length} {house.windows.length === 1 ? 'raam' : 'ramen'} op het gelijkvloers
            {house.windows.length > 0 ? ` (${house.windows.map((w) => `${w.wM.toFixed(1)} × ${w.hM.toFixed(1)} m`).join(', ')})` : ''}
          </li>
          {house.doors.map((d, i) => (
            <li key={i}>
              {DOOR_LABEL[d.type]} {d.wM.toFixed(1)} × {d.hM.toFixed(1)} m
            </li>
          ))}
        </ul>
        <ReportForm houseId={house.id} />
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Hoeveel lichtjes?</h2>
          <table>
            <tbody>
              <Row label="Langs de vensterbank / plint, tussen ramen en deuren" value={e.sillM} />
              <Row label="Rond de ramen (links, boven, rechts)" value={e.windowsM} />
              <Row label="Rond de deur(en), vanaf de vensterbank" value={e.doorsM} />
              <Row label="Overgangen tussen ramen en deur" value={e.routingM} />
              <Row label={`Marge ${Math.round(MARGIN * 100)} %`} value={e.marginM} />
              <tr>
                <th>Nodig (verlichte lengte)</th>
                <th>{e.neededLitM} m</th>
              </tr>
            </tbody>
          </table>
          <p className="muted" style={{ marginTop: 12 }}>
            De strengen zijn niet koppelbaar: elke streng heeft een eigen adapter met stekker. Er zit 3 m aanloopsnoer aan; met het verlengsnoer
            (tussen adapter en lichtjes) kan de adapter verder weg, bv. binnen aan een stopcontact.
          </p>
        </section>

        <section className="card">
          <h2>Bestellen</h2>
          {isOrderedElsewhere(house.id) ? (
            <p>Deze buren hebben hun lichtjes zelf al besteld en doen mee in de ketting. Hier hoeft niets meer besteld te worden.</p>
          ) : isOrdered ? (
            <>
              <p>Voor dit huis is al besteld. Wil je de bestelling aanpassen? Gebruik de link uit je bevestiging.</p>
              <MyOrderLink houseId={house.id} />
            </>
          ) : isOrderingOpen() ? (
            <OrderForm houseNumber={house.numbers[0]} neededLitM={e.neededLitM} initialItems={house.advice} />
          ) : (
            <p>Bestellen is afgesloten.</p>
          )}
        </section>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <tr>
      <td>{label}</td>
      <td>{value.toFixed(1)} m</td>
    </tr>
  );
}
