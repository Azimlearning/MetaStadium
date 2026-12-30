'use client';

import type { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { reportingOpen } from '@/lib/reports/config';

export type Account = { status: 'loading' | 'out' | 'error' } | { status: 'in'; user: User };

export function useAccount(): Account {
  const [account, setAccount] = useState<Account>({ status: 'loading' });
  useEffect(() => {
    if (!reportingOpen) return;
    let stop: (() => void) | undefined;
    let live = true;
    import('@/lib/reports/store')
      .then((store) => {
        if (live) stop = store.watchUser((user) => setAccount(user ? { status: 'in', user } : { status: 'out' }));
      })
      .catch(() => live && setAccount({ status: 'error' }));
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  return account;
}

export function SignIn({ account, reason }: { account: Account; reason: string }) {
  const [failed, setFailed] = useState(false);
  if (account.status === 'loading') return <p className="text-text-dim">Checking whether you are signed in.</p>;
  if (account.status === 'error') return <p role="alert">Sign-in could not be loaded. Check your connection and reload the page.</p>;
  return (
    <div className="flex flex-col items-start gap-4">
      <p>{reason}</p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          setFailed(false);
          import('@/lib/reports/store').then((s) => s.signIn()).catch(() => setFailed(true));
        }}
      >
        Sign in with Google
      </button>
      {failed && <p role="alert">Sign-in did not finish. If a window was blocked, allow pop-ups for this site and try again.</p>}
    </div>
  );
}
