// Site settings. Personal details of the organiser (name, phone, IBAN) are NOT in this public
// repository: they come from environment variables, set on Vercel (Settings → Environment
// Variables) and locally in .env.local. See README.md, "Instellingen van de organisator".

function env(name: string): string {
  return (process.env[name] ?? '').trim();
}

export const SETTINGS = {
  title: 'Kerstlichtjes Dirk Martensstraat',
  /** First name of the organiser, shown on the site. Env: ORGANIZER_NAME */
  get organizerName() {
    return env('ORGANIZER_NAME');
  },
  /** Phone or e-mail of the organiser, shown on the site. Env: ORGANIZER_CONTACT */
  get organizerContact() {
    return env('ORGANIZER_CONTACT');
  },
  /** Shown after ordering and used in the payment QR code. Env: PAYMENT_IBAN */
  get iban() {
    return env('PAYMENT_IBAN');
  },
  /** Account holder name for the transfer. Env: PAYMENT_ACCOUNT_HOLDER */
  get accountHolder() {
    return env('PAYMENT_ACCOUNT_HOLDER');
  },
  /** ISO date (e.g. 2026-12-12); after this the order form closes. Empty = always open. Env: ORDER_DEADLINE */
  get orderDeadline() {
    return env('ORDER_DEADLINE');
  },
  /** Free text in the transfer, `{nr}` is replaced by the house number. */
  paymentMessage: 'Kerstlichtjes DMS {nr}',
};

export function paymentMessageFor(houseNumber: string): string {
  return SETTINGS.paymentMessage.replace('{nr}', houseNumber);
}

export function isOrderingOpen(now = new Date()): boolean {
  if (!SETTINGS.orderDeadline) return true;
  return now <= new Date(`${SETTINGS.orderDeadline}T23:59:59+01:00`);
}
