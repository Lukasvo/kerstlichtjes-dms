import Link from 'next/link';
import { ORDERED_ELSEWHERE } from '@/config/orderedElsewhere';
import { ALL_PRODUCTS } from '@/config/products';
import { deleteOrder, setPaid } from '@/lib/actions';
import { type FacadeReport, type Order, db } from '@/lib/db';
import { formatEuro, litMetres } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Beheer', referrer: 'no-referrer' as const };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key = '' } = await searchParams;
  const data = key ? await loadAdmin(key) : null;
  if (!data) return <LoginForm hasTried={Boolean(key)} />;
  const { orders, reports } = data;
  const total = orders.reduce((s, o) => s + o.total_cents, 0);
  const received = orders.reduce((s, o) => s + (o.paid ? (o.paid_cents ?? 0) : 0), 0);
  const changedAfterPayment = orders.filter((o) => o.paid && o.paid_cents !== o.total_cents);
  const perProduct = ALL_PRODUCTS.map((p) => ({
    product: p,
    qty: orders.reduce((s, o) => s + o.items.filter((i) => i.sku === p.sku).reduce((a, i) => a + i.qty, 0), 0),
  })).filter((x) => x.qty > 0);

  return (
    <main>
      <p>
        <Link href="/">← Naar de site</Link>
      </p>
      <h1>Beheer</h1>
      <p className="muted">Bewaar deze link voor jezelf. Wie hem heeft, kan betalingen afvinken.</p>

      <div className="stats">
        <div className="stat">
          <strong>{orders.length}</strong> bestellingen
        </div>
        <div className="stat">
          <strong>{formatEuro(total)}</strong> besteld
        </div>
        <div className="stat">
          <strong>{formatEuro(received)}</strong> ontvangen
        </div>
        <div className="stat">
          <strong>{formatEuro(total - received)}</strong> nog te ontvangen
        </div>
      </div>

      {changedAfterPayment.length > 0 ? (
        <p className="notice">
          Na betaling aangepast: {changedAfterPayment.map((o) => `nr ${o.house_number} (${formatEuro(o.total_cents - (o.paid_cents ?? 0))})`).join(', ')}
        </p>
      ) : null}

      <section className="card">
        <h2>De grote bestelling bij 123led</h2>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Aantal</th>
              <th>Subtotaal</th>
            </tr>
          </thead>
          <tbody>
            {perProduct.map(({ product, qty }) => (
              <tr key={product.sku}>
                <td>
                  <a href={product.url} target="_blank" rel="noreferrer">
                    {product.name}
                  </a>
                </td>
                <td>{qty}</td>
                <td>{formatEuro(product.priceCents * qty)}</td>
              </tr>
            ))}
            <tr>
              <th>Totaal (zonder verzending)</th>
              <th>{perProduct.reduce((s, x) => s + x.qty, 0)}</th>
              <th>{formatEuro(total)}</th>
            </tr>
          </tbody>
        </table>
        {ORDERED_ELSEWHERE.length > 0 ? (
          <p className="muted" style={{ marginTop: 8 }}>
            Hebben (ook) zelf lichtjes gekocht, buiten deze bestelling: nr {ORDERED_ELSEWHERE.join(', ')}.
          </p>
        ) : null}
        <p className="muted" style={{ marginTop: 8 }}>
          <a href={`/beheer/csv?key=${encodeURIComponent(key)}`}>Download alle bestellingen als CSV</a>
        </p>
      </section>

      <section className="card">
        <h2>Bestellingen</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nr</th>
                <th>Naam</th>
                <th>Bestelling</th>
                <th>Bedrag</th>
                <th>Betaald</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <OrderRow key={o.id} order={o} adminKey={key} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {reports.length > 0 ? (
        <section className="card">
          <h2>Meldingen over gevels</h2>
          <ul>
            {reports.map((r) => (
              <li key={r.id}>
                <strong>nr {r.house_id}</strong>: {r.message} {r.contact ? <span className="muted">({r.contact})</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

function OrderRow({ order: o, adminKey }: { order: Order; adminKey: string }) {
  return (
    <tr>
      <td>{o.house_number}</td>
      <td>
        {o.name}
        {o.contact ? <div className="muted">{o.contact}</div> : null}
        {o.note ? <div className="muted">“{o.note}”</div> : null}
      </td>
      <td>
        {o.items.map((i) => `${i.qty}× ${i.sku}`).join(', ')}
        <div className="muted">{litMetres(o.items)} m verlicht</div>
      </td>
      <td>{formatEuro(o.total_cents)}</td>
      <td>
        <form action={setPaid}>
          <input type="hidden" name="key" value={adminKey} />
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="paid" value={String(!o.paid)} />
          <button type="submit" className={o.paid ? 'badge badge-ok' : 'badge badge-warn'}>
            {o.paid ? `✓ ${formatEuro(o.paid_cents ?? 0)}` : 'Nog niet'}
          </button>
        </form>
      </td>
      <td>
        <form action={deleteOrder}>
          <input type="hidden" name="key" value={adminKey} />
          <input type="hidden" name="id" value={o.id} />
          <button type="submit" className="button-danger" aria-label={`Bestelling nummer ${o.house_number} verwijderen`}>
            ✕
          </button>
        </form>
      </td>
    </tr>
  );
}

function LoginForm({ hasTried }: { hasTried: boolean }) {
  return (
    <main>
      <h1>Beheer</h1>
      <form className="card" method="get">
        <label>
          <span>Beheersleutel</span>
          <input name="key" type="password" required />
        </label>
        {hasTried ? <p className="error">Die sleutel klopt niet.</p> : null}
        <button className="primary" type="submit">
          Openen
        </button>
      </form>
    </main>
  );
}

async function loadAdmin(key: string): Promise<{ orders: Order[]; reports: FacadeReport[] } | null> {
  try {
    const [orders, reports] = await Promise.all([db.adminOrders(key), db.adminReports(key)]);
    return { orders: [...orders].sort((a, b) => Number.parseInt(a.house_number, 10) - Number.parseInt(b.house_number, 10)), reports };
  } catch (error) {
    if (error instanceof Error && error.message.includes('forbidden')) return null;
    throw error;
  }
}
