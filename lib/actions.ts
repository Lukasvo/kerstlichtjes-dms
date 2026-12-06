'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { houseByNumber } from '@/config/houses';
import { isOrderedElsewhere } from '@/config/orderedElsewhere';
import { isOrderingOpen } from '@/config/settings';
import { db, isDbConfigured, isUuid } from '@/lib/db';
import { normaliseItems, totalCents } from '@/lib/pricing';

export interface FormState {
  error?: string;
  ok?: boolean;
}

const itemsSchema = z.array(z.object({ sku: z.string().max(20), qty: z.number().int().min(0).max(10) })).max(20);

const orderSchema = z.object({
  houseNumber: z.string().trim().min(1).max(10),
  name: z.string().trim().min(1, 'Vul je naam in').max(80),
  contact: z.string().trim().max(120),
  note: z.string().trim().max(500),
  items: z.string().transform((raw, ctx) => {
    const parsed = itemsSchema.safeParse(JSON.parse(raw || '[]'));
    if (!parsed.success) {
      ctx.addIssue({ code: 'custom', message: 'Ongeldige bestelling' });
      return z.NEVER;
    }
    return parsed.data;
  }),
});

function readOrderForm(formData: FormData) {
  return orderSchema.safeParse({
    houseNumber: formData.get('houseNumber'),
    name: formData.get('name'),
    contact: formData.get('contact') ?? '',
    note: formData.get('note') ?? '',
    items: formData.get('items'),
  });
}

export async function createOrder(_: FormState, formData: FormData): Promise<FormState> {
  if (!isDbConfigured()) return { error: 'Geen database ingesteld: lokaal kun je de site bekijken, maar niet bestellen.' };
  if (!isOrderingOpen()) return { error: 'Bestellen is afgesloten.' };
  const parsed = readOrderForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Controleer het formulier' };
  const house = houseByNumber(parsed.data.houseNumber);
  if (!house) return { error: 'Onbekend huisnummer' };
  if (isOrderedElsewhere(house.id)) return { error: 'Voor dit huis zijn de lichtjes al zelf besteld.' };
  const items = normaliseItems(parsed.data.items);
  if (items.length === 0) return { error: 'Kies minstens één product' };
  const token = await createOrGetToken(house.id, parsed.data, items);
  if (!token) return { error: 'Voor dit huis is al besteld. Gebruik de link uit je bevestiging om ze aan te passen.' };
  revalidatePath('/');
  redirect(`/bestelling/${token}`);
}

async function createOrGetToken(
  houseId: string,
  data: { houseNumber: string; name: string; contact: string; note: string },
  items: ReturnType<typeof normaliseItems>,
): Promise<string | null> {
  try {
    return await db.createOrder({
      p_house_id: houseId,
      p_house_number: data.houseNumber,
      p_name: data.name,
      p_contact: data.contact,
      p_note: data.note,
      p_items: items,
      p_total_cents: totalCents(items),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already_ordered')) return null;
    throw error;
  }
}

export async function updateOrder(_: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get('token') ?? '');
  if (!isUuid(token)) return { error: 'Ongeldige link' };
  if (!isOrderingOpen()) return { error: 'Bestellen is afgesloten. Contacteer de organisator.' };
  const parsed = readOrderForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Controleer het formulier' };
  const items = normaliseItems(parsed.data.items);
  if (items.length === 0) return { error: 'Kies minstens één product, of annuleer je bestelling' };
  await db.updateOrder({
    p_token: token,
    p_name: parsed.data.name,
    p_contact: parsed.data.contact,
    p_note: parsed.data.note,
    p_items: items,
    p_total_cents: totalCents(items),
  });
  revalidatePath('/');
  revalidatePath(`/bestelling/${token}`);
  return { ok: true };
}

export async function cancelOrder(formData: FormData): Promise<void> {
  const token = String(formData.get('token') ?? '');
  if (!isUuid(token)) return;
  await db.cancelOrder(token);
  revalidatePath('/');
  redirect('/?geannuleerd=1');
}

const reportSchema = z.object({
  houseId: z.string().trim().min(1).max(40),
  message: z.string().trim().min(3, 'Beschrijf kort wat er niet klopt').max(1000),
  contact: z.string().trim().max(120),
});

export async function reportFacade(_: FormState, formData: FormData): Promise<FormState> {
  if (!isDbConfigured()) return { error: 'Geen database ingesteld: lokaal kun je geen meldingen versturen.' };
  const parsed = reportSchema.safeParse({
    houseId: formData.get('houseId'),
    message: formData.get('message'),
    contact: formData.get('contact') ?? '',
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Controleer het formulier' };
  await db.reportFacade(parsed.data.houseId, parsed.data.message, parsed.data.contact);
  return { ok: true };
}

export async function setPaid(formData: FormData): Promise<void> {
  const key = String(formData.get('key') ?? '');
  const id = String(formData.get('id') ?? '');
  const paid = formData.get('paid') === 'true';
  if (!isUuid(id)) return;
  await db.adminSetPaid(key, id, paid);
  revalidatePath('/beheer');
}

export async function deleteOrder(formData: FormData): Promise<void> {
  const key = String(formData.get('key') ?? '');
  const id = String(formData.get('id') ?? '');
  if (!isUuid(id)) return;
  await db.adminDeleteOrder(key, id);
  revalidatePath('/beheer');
  revalidatePath('/');
}
