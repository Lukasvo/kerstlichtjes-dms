'use client';

import { useEffect } from 'react';
import { rememberOrder } from '@/lib/rememberOrder';

export function RememberOrder({ houseId, token }: { houseId: string; token: string }) {
  useEffect(() => rememberOrder(houseId, token), [houseId, token]);
  return null;
}
