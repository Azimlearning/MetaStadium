'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { OBSTRUCTIONS, type ObstructionType } from '@/lib/reports/aggregate';
import { reportingOpen } from '@/lib/reports/config';
import { describeSeat, middleRow, rowName, seatHref } from '@/lib/seat';
import { requireSeat } from '@/lib/venues';
import { SeatPicture } from './SeatPicture';
import { SignIn, useAccount } from './account';

const STEPS = ['Which row were you in?', 'What was in the way?', 'Where was it?', 'Anything to add?'];
const AREAS = ['top left', 'top middle', 'top right', 'left', 'middle', 'right', 'bottom left', 'bottom middle', 'bottom right'];

export function ReportForm({ venueId, blockId }: { venueId: string; blockId: string }) {
  const { venue, block } = requireSeat(venueId, blockId);
  const account = useAccount();
  const [step, setStep] = useState(0);
  const [row, setRow] = useState(middleRow(block));
  const [type, setType] = useState<ObstructionType | null>(null);
  const [area, setArea] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [state, setState] = useState<'editing' | 'sending' | 'sent' | 'failed' | 'limit'>('editing');
  const seat = useMemo(() => describeSeat(venue, block, row), [venue, block, row]);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step, state]);

  const back = <Link className="btn" href={seatHref(venueId, block.id, row)}>Back to {block.label}</Link>;
  if (!reportingOpen) {
    return <div className="flex flex-col items-start gap-4"><p>Reporting is not open yet. Until it is, every block shows “No reports yet”.</p>{back}</div>;
  }
  if (state === 'sent') {
    return (
      <div className="panel flex flex-col items-start gap-4 p-4">
        <h2 ref={heading} tabIndex={-1} className="font-display text-lg">Thanks, that went to review</h2>
        <p>It appears publicly once somebody has checked it.</p>{back}
      </div>
    );
  }
  if (account.status !== 'in') return <SignIn account={account} reason="Sign in to report. It keeps false reports out; your name and email are never shown." />;

  const ready = [true, type !== null, area !== null, true][step]!;
  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };
  const send = async () => {
    moved.current = true;
    setState('sending');
    const store = await import('@/lib/reports/store');
    try {
      await store.submitReport({ venueId, blockId: block.id, rowStart: row, rowEnd: row, obstructionType: type!, area: area!, description: description.trim() });
      setState('sent');
    } catch (error) {
      setState(error instanceof store.DailyLimitError ? 'limit' : 'failed');
    }
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) void (step < STEPS.length - 1 ? go(step + 1) : send());
      }}
    >
      <p className="tabular-num text-sm text-text-dim">Step {step + 1} of {STEPS.length}</p>
      <h2 ref={heading} tabIndex={-1} id="step" className="font-display text-xl">{STEPS[step]}</h2>

      {step === 0 && (
        <label className="flex flex-col gap-2">
          <span className="text-text-dim">Row, counted from the front of {block.label}</span>
          <select className="field max-w-40" value={row} onChange={(e) => setRow(Number(e.target.value))}>
            {Array.from({ length: block.rowEnd - block.rowStart + 1 }, (_, i) => block.rowStart + i).map((r) => <option key={r} value={r}>{rowName(venue, r)}</option>)}
          </select>
        </label>
      )}
      {step === 1 && (
        <div role="radiogroup" aria-labelledby="step" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OBSTRUCTIONS.map((o) => (
            <label key={o.id} className="btn cursor-pointer justify-start has-[:checked]:border-accent has-[:checked]:text-accent">
              <input type="radio" name="type" className="accent-accent" checked={type === o.id} onChange={() => setType(o.id)} />{o.label}
            </label>
          ))}
        </div>
      )}
      {step === 2 && (
        <>
          <p className="text-text-dim">Tap the part of the view it covered.</p>
          <SeatPicture
            venue={venue} block={block} seat={seat} className="h-[45vh] min-h-64"
            overlay={(
              <div role="radiogroup" aria-labelledby="step" className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                {AREAS.map((name, i) => (
                  <label key={name} className="flex cursor-pointer items-center justify-center border border-text/20 hover:bg-accent/20 has-[:checked]:bg-warn/40 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
                    <input type="radio" name="area" className="sr-only" checked={area === i} onChange={() => setArea(i)} />
                    <span className={area === i ? 'rounded-sm bg-bg/80 px-2 text-sm' : 'sr-only'}>{name}</span>
                  </label>
                ))}
              </div>
            )}
          />
        </>
      )}
      {step === 3 && (
        <label className="flex flex-col gap-2">
          <span className="text-text-dim">Optional. For example: “hides the near corner flag”. Please leave out names.</span>
          <textarea className="field py-2" rows={3} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
          <span className="tabular-num text-sm text-text-dim">{description.length} of 300</span>
        </label>
      )}

      {state === 'failed' && <p role="alert">That did not send. Nothing you entered is lost: check your connection and try again.</p>}
      {state === 'limit' && <p role="alert">You have sent 5 reports today, which is the limit. Try again tomorrow.</p>}
      <div className="flex flex-wrap gap-3">
        {step > 0 && <button type="button" className="btn" onClick={() => go(step - 1)}>Back</button>}
        <button type="submit" className="btn btn-primary" disabled={!ready || state === 'sending'}>
          {step < STEPS.length - 1 ? 'Next' : state === 'sending' ? 'Sending' : 'Send for review'}
        </button>
      </div>
    </form>
  );
}
