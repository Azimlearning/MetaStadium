'use client';

import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

let supported: boolean | null = null;
function hasWebGL(): boolean {
  if (supported === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      supported = gl !== null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

/** Shows `plan` until 3D is ready, and for good where 3D cannot run. */
export function Scene3D({ plan, children }: { plan: ReactNode; children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'on' | 'off'>('checking');
  useEffect(() => setState(hasWebGL() ? 'on' : 'off'), []);

  const unavailable = (
    <>
      {plan}
      <p className="absolute inset-x-0 bottom-0 bg-bg/80 p-2 text-center text-sm text-text-dim">
        3D is not available in this browser. This is the plan from above; every figure still works.
      </p>
    </>
  );
  if (state === 'checking') return plan;
  if (state === 'off') return unavailable;
  return (
    <Boundary fallback={unavailable}>
      <Suspense fallback={plan}>{children}</Suspense>
    </Boundary>
  );
}
