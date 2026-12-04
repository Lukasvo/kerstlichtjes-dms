import { db } from '@/lib/db';
import { litMetres } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

function cell(value: string | number | null): string {
  const text = String(value ?? '');
  // Neutralise spreadsheet formulas and quote every cell.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const orders = await db.adminOrders(key).catch(() => null);
  if (!orders) return new Response('Forbidden', { status: 403 });
  const header = ['huisnummer', 'naam', 'contact', 'opmerking', 'producten', 'meter verlicht', 'bedrag', 'betaald', 'betaald bedrag', 'besteld op'];
  const rows = orders.map((o) => [
    o.house_number,
    o.name,
    o.contact,
    o.note,
    o.items.map((i) => `${i.qty}x ${i.sku}`).join(' + '),
    litMetres(o.items),
    (o.total_cents / 100).toFixed(2),
    o.paid ? 'ja' : 'nee',
    o.paid_cents == null ? '' : (o.paid_cents / 100).toFixed(2),
    o.created_at,
  ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(';')).join('\n');
  return new Response(`﻿${csv}\n`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="kerstlichtjes-bestellingen.csv"',
      'cache-control': 'no-store',
    },
  });
}
