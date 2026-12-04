import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { OrderLine } from '@/config/estimate';

export interface Order {
  id: string;
  house_id: string;
  house_number: string;
  name: string;
  contact: string | null;
  note: string | null;
  items: OrderLine[];
  total_cents: number;
  edit_token: string;
  paid: boolean;
  paid_cents: number | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FacadeReport {
  id: string;
  house_id: string;
  message: string;
  contact: string | null;
  created_at: string;
}

export interface PublicOrder {
  house_id: string;
  items: OrderLine[];
}

/** False when running locally without database keys: pages still render, ordering is off. */
export function isDbConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);
}

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Geen database ingesteld (SUPABASE_URL en SUPABASE_PUBLISHABLE_KEY ontbreken in .env.local)');
  return createClient(url, key, { auth: { persistSession: false } });
}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const db = {
  publicOrders: async () => (isDbConfigured() ? rpc<PublicOrder[]>('public_orders') : []),
  createOrder: (args: {
    p_house_id: string;
    p_house_number: string;
    p_name: string;
    p_contact: string;
    p_note: string;
    p_items: OrderLine[];
    p_total_cents: number;
  }) => rpc<string>('create_order', args),
  getOrder: async (token: string) => (await rpc<Order[]>('get_order', { p_token: token }))[0] ?? null,
  updateOrder: (args: {
    p_token: string;
    p_name: string;
    p_contact: string;
    p_note: string;
    p_items: OrderLine[];
    p_total_cents: number;
  }) => rpc<void>('update_order', args),
  cancelOrder: (token: string) => rpc<void>('cancel_order', { p_token: token }),
  reportFacade: (houseId: string, message: string, contact: string) =>
    rpc<void>('report_facade', { p_house_id: houseId, p_message: message, p_contact: contact }),
  adminOrders: (key: string) => rpc<Order[]>('admin_orders', { p_key: key }),
  adminReports: (key: string) => rpc<FacadeReport[]>('admin_reports', { p_key: key }),
  adminSetPaid: (key: string, id: string, paid: boolean) => rpc<void>('admin_set_paid', { p_key: key, p_id: id, p_paid: paid }),
  adminDeleteOrder: (key: string, id: string) => rpc<void>('admin_delete_order', { p_key: key, p_id: id }),
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}
