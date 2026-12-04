'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { readRememberedOrder } from '@/lib/rememberOrder';

/** Shows "open my order" when this browser placed the order for the house. */
export function MyOrderLink({ houseId }: { houseId: string }) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(readRememberedOrder(houseId)), [houseId]);
  if (!token) return null;
  return (
    <Link className="button button-primary" href={`/bestelling/${token}`}>
      Mijn bestelling openen
    </Link>
  );
}
