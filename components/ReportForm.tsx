'use client';

import { useActionState, useState } from 'react';
import { type FormState, reportFacade } from '@/lib/actions';

export function ReportForm({ houseId }: { houseId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<FormState, FormData>(reportFacade, {});
  if (state.ok) return <p className="success">Bedankt, de organisator kijkt het na.</p>;
  if (!isOpen)
    return (
      <button type="button" onClick={() => setIsOpen(true)}>
        Klopt je gevel niet?
      </button>
    );
  return (
    <form action={formAction}>
      <input type="hidden" name="houseId" value={houseId} />
      <label>
        <span>Wat klopt er niet? (bv. "4 ramen i.p.v. 2", "garagepoort, geen deur")</span>
        <textarea name="message" rows={3} required maxLength={1000} />
      </label>
      <label>
        <span>Gsm of e-mail (optioneel)</span>
        <input name="contact" maxLength={120} />
      </label>
      {state.error ? <p className="error">{state.error}</p> : null}
      <button type="submit" disabled={isPending}>
        {isPending ? 'Bezig…' : 'Doorsturen'}
      </button>
    </form>
  );
}
