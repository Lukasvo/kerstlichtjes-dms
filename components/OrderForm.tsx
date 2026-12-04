'use client';

import { useActionState, useState } from 'react';
import type { OrderLine } from '@/config/estimate';
import { ACCESSORIES, LIGHT_STRINGS } from '@/config/products';
import { type FormState, createOrder, updateOrder } from '@/lib/actions';
import { MAX_QTY_PER_PRODUCT, formatEuro, litMetres, totalCents } from '@/lib/pricing';

interface OrderFormProps {
  houseNumber: string;
  neededLitM: number;
  initialItems: OrderLine[];
  /** Present when editing an existing order. */
  edit?: { token: string; name: string; contact: string; note: string };
}

const PRODUCTS = [...LIGHT_STRINGS, ...ACCESSORIES];

export function OrderForm({ houseNumber, neededLitM, initialItems, edit }: OrderFormProps) {
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.sku, initialItems.find((i) => i.sku === p.sku)?.qty ?? 0])),
  );
  const [state, formAction, isPending] = useActionState<FormState, FormData>(edit ? updateOrder : createOrder, {});
  const items = Object.entries(qty)
    .filter(([, n]) => n > 0)
    .map(([sku, n]) => ({ sku, qty: n }));
  const lit = litMetres(items);
  const total = totalCents(items);
  const change = (sku: string, delta: number) =>
    setQty((q) => ({ ...q, [sku]: Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, (q[sku] ?? 0) + delta)) }));

  return (
    <form action={formAction}>
      <input type="hidden" name="houseNumber" value={houseNumber} />
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      {edit ? <input type="hidden" name="token" value={edit.token} /> : null}
      {PRODUCTS.map((p) => (
        <div className="product-row" key={p.sku}>
          <div>
            {p.name}
            <small>
              {formatEuro(p.priceCents)} ·{' '}
              <a href={p.url} target="_blank" rel="noreferrer">
                bekijk bij 123led
              </a>
            </small>
          </div>
          <div className="stepper">
            <button type="button" onClick={() => change(p.sku, -1)} aria-label={`Minder ${p.name}`}>
              −
            </button>
            <output aria-live="polite">{qty[p.sku]}</output>
            <button type="button" onClick={() => change(p.sku, 1)} aria-label={`Meer ${p.name}`}>
              +
            </button>
          </div>
        </div>
      ))}
      <p className={lit >= neededLitM ? 'success' : 'error'} style={{ marginTop: 12 }}>
        {lit} m verlicht gekozen, nodig volgens de schatting: {neededLitM} m
        {lit < neededLitM ? '. Dat is te kort voor de hele gevel.' : '.'}
      </p>
      <div className="total-row">
        <span>Totaal</span>
        <span>{formatEuro(total)}</span>
      </div>
      <label>
        <span>Je naam</span>
        <input name="name" required maxLength={80} defaultValue={edit?.name} autoComplete="name" />
      </label>
      <label>
        <span>Gsm of e-mail (optioneel, alleen voor de organisator)</span>
        <input name="contact" maxLength={120} defaultValue={edit?.contact} />
      </label>
      <label>
        <span>Opmerking (optioneel)</span>
        <textarea name="note" rows={2} maxLength={500} defaultValue={edit?.note} />
      </label>
      {state.error ? <p className="error">{state.error}</p> : null}
      {state.ok ? <p className="success">Je bestelling is bijgewerkt.</p> : null}
      <button className="primary" type="submit" disabled={isPending || items.length === 0}>
        {isPending ? 'Bezig…' : edit ? 'Wijzigingen bewaren' : `Bestellen (${formatEuro(total)})`}
      </button>
    </form>
  );
}
