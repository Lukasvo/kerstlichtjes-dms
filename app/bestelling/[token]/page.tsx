import Link from 'next/link';
import { notFound } from 'next/navigation';
import { houseByNumber } from '@/config/houses';
import { productBySku } from '@/config/products';
import { SETTINGS, paymentMessageFor } from '@/config/settings';
import { CopyButton } from '@/components/CopyButton';
import { OrderForm } from '@/components/OrderForm';
import { RememberOrder } from '@/components/RememberOrder';
import { cancelOrder } from '@/lib/actions';
import { db, isUuid } from '@/lib/db';
import { epcQrSvg } from '@/lib/epc';
import { formatEuro } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export const metadata = { referrer: 'no-referrer' as const };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isUuid(token)) notFound();
  const order = await db.getOrder(token);
  if (!order) notFound();
  const house = houseByNumber(order.house_number);
  const message = paymentMessageFor(order.house_number);
  const outstanding = order.total_cents - (order.paid ? (order.paid_cents ?? 0) : 0);
  const qr = outstanding > 0 ? await epcQrSvg({ name: SETTINGS.accountHolder, iban: SETTINGS.iban, amountCents: outstanding, message }) : null;

  return (
    <main>
      <RememberOrder houseId={order.house_id} token={token} />
      <p>
        <Link href="/">← Terug naar de straat</Link>
      </p>
      <h1>Bestelling nummer {house?.numbers.join(', ') ?? order.house_number}</h1>
      <p className="notice">
        Bewaar deze pagina (bladwijzer of link): hiermee kun je je bestelling later nog aanpassen of annuleren. Deel de link niet.
      </p>

      <div className="grid-2">
        <section className="card">
          <h2>{order.paid && outstanding <= 0 ? 'Betaald, bedankt!' : 'Betalen'}</h2>
          {order.paid && outstanding <= 0 ? (
            <p className="success">De organisator heeft je betaling van {formatEuro(order.paid_cents ?? order.total_cents)} ontvangen.</p>
          ) : (
            <>
              <p>
                Schrijf {order.paid ? 'het verschil' : 'het bedrag'} over{SETTINGS.organizerName ? ` naar ${SETTINGS.organizerName}` : ''}. De
                organisator vinkt af wie betaald heeft.
              </p>
              {!SETTINGS.iban ? (
                <p className="notice">
                  Het rekeningnummer volgt nog. Je krijgt het van {SETTINGS.organizerName || 'de organisator'}
                  {SETTINGS.organizerContact ? ` (${SETTINGS.organizerContact})` : ''}.
                </p>
              ) : null}
              {SETTINGS.iban ? <CopyRow label="Rekeningnummer" value={SETTINGS.iban} /> : null}
              {SETTINGS.accountHolder ? <CopyRow label="Op naam van" value={SETTINGS.accountHolder} /> : null}
              <CopyRow label="Bedrag" value={(outstanding / 100).toFixed(2).replace('.', ',')} display={formatEuro(outstanding)} />
              <CopyRow label="Mededeling" value={message} />
              {qr ? (
                <div style={{ marginTop: 12 }}>
                  <p className="muted">Of scan met je bank-app:</p>
                  <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
                </div>
              ) : null}
            </>
          )}
        </section>

        <section className="card">
          <h2>Je bestelling</h2>
          <table>
            <tbody>
              {order.items.map((line) => {
                const product = productBySku(line.sku);
                return (
                  <tr key={line.sku}>
                    <td>
                      {line.qty} × {product?.name ?? line.sku}
                    </td>
                    <td>{formatEuro((product?.priceCents ?? 0) * line.qty)}</td>
                  </tr>
                );
              })}
              <tr>
                <th>Totaal</th>
                <th>{formatEuro(order.total_cents)}</th>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Aanpassen</h2>
        <OrderForm
          houseNumber={order.house_number}
          neededLitM={house?.estimate.neededLitM ?? 0}
          initialItems={order.items}
          edit={{ token, name: order.name, contact: order.contact ?? '', note: order.note ?? '' }}
        />
      </section>

      {!order.paid ? (
        <form action={cancelOrder} className="card">
          <input type="hidden" name="token" value={token} />
          <p>Toch niet meedoen?</p>
          <button className="button-danger" type="submit">
            Bestelling annuleren
          </button>
        </form>
      ) : null}
    </main>
  );
}

function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  return (
    <div className="copy-row">
      <div>
        <div className="muted">{label}</div>
        <code>{display ?? value}</code>
      </div>
      <CopyButton value={value} />
    </div>
  );
}
