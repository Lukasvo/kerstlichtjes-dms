import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SETTINGS } from '@/config/settings';
import './globals.css';

export const metadata: Metadata = {
  title: SETTINGS.title,
  description: 'Samen kerstlichtjes ophangen in de Dirk Martensstraat: wat elk huis nodig heeft, wat het kost, en één gezamenlijke bestelling.',
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: '#0f1724',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
