import type { OrderLine } from '@/config/estimate';
import { ALL_PRODUCTS, LIGHT_STRINGS, productBySku } from '@/config/products';

export const MAX_QTY_PER_PRODUCT = 10;

/** Keeps known products with a sane quantity, in catalogue order. */
export function normaliseItems(items: OrderLine[]): OrderLine[] {
  return ALL_PRODUCTS.map((product) => {
    const qty = items.filter((i) => i.sku === product.sku).reduce((s, i) => s + i.qty, 0);
    return { sku: product.sku, qty: Math.max(0, Math.min(MAX_QTY_PER_PRODUCT, Math.floor(qty))) };
  }).filter((line) => line.qty > 0);
}

export function totalCents(items: OrderLine[]): number {
  return items.reduce((s, line) => s + (productBySku(line.sku)?.priceCents ?? 0) * line.qty, 0);
}

export function litMetres(items: OrderLine[]): number {
  return items.reduce((s, line) => s + (LIGHT_STRINGS.find((p) => p.sku === line.sku)?.litM ?? 0) * line.qty, 0);
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
