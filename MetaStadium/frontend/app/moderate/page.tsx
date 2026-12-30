import type { Metadata } from 'next';
import { Moderation } from '@/components/Moderation';

export const metadata: Metadata = { title: 'Review reports', robots: { index: false } };

export default function ModeratePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="font-display text-2xl font-medium">Review reports</h1>
      <Moderation />
    </div>
  );
}
