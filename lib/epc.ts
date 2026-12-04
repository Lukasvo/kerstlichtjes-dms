import 'server-only';
import QRCode from 'qrcode';

/**
 * EPC "SEPA credit transfer" QR code (scan with a Belgian banking app to prefill the transfer).
 * This only fills in a normal bank transfer; there is no payment integration.
 */
export async function epcQrSvg({
  name,
  iban,
  amountCents,
  message,
}: {
  name: string;
  iban: string;
  amountCents: number;
  message: string;
}): Promise<string | null> {
  if (!iban || !name) return null;
  const payload = [
    'BCD',
    '002',
    '1',
    'SCT',
    '',
    name.slice(0, 70),
    iban.replace(/\s+/g, ''),
    `EUR${(amountCents / 100).toFixed(2)}`,
    '',
    '',
    message.slice(0, 140),
  ].join('\n');
  return QRCode.toString(payload, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 });
}
