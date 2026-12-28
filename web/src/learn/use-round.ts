import { useState } from 'react';
import { answerStep, currentStep, nextStep } from '../../../lib/learn.js';
import type { Say } from './parts';
import type { Step, Tunnel } from './types';

export interface Round {
  tunnel: Tunnel | null;
  /** What the steps of this round are built from. */
  ctx: object;
}

const top = () => window.scrollTo({ top: 0 });

/**
 * A round in progress. Nothing is saved before the reader says it is learned: leaving halfway changes no answer.
 * A dictation says its word when it opens (the reader just touched the button that led to it).
 */
export function useRound(start: (round: number) => Round, onSay: Say) {
  const [round, setRound] = useState(() => start(1));
  const [tunnel, setTunnel] = useState(round.tunnel);
  const [picked, setPicked] = useState<number[]>([]);
  const [done, setDone] = useState(false);

  const sayIfListening = (next: Tunnel) => {
    const step = currentStep(next) as Step | null;
    if (step?.kind === 'listen' && !next.answered) onSay?.(step.of === 'phrase' ? step.phrase.en : step.word);
  };

  return {
    tunnel,
    picked,
    setPicked,
    done,
    answer(value: string | number) {
      if (!tunnel) return;
      setTunnel(answerStep(tunnel, value, round.ctx) as Tunnel);
      setPicked([]);
    },
    next() {
      if (!tunnel) return;
      const next = nextStep(tunnel) as Tunnel;
      setTunnel(next);
      setPicked([]);
      top();
      sayIfListening(next);
    },
    again() {
      if (!tunnel) return;
      const fresh = start(tunnel.round + 1);
      setRound(fresh);
      setTunnel(fresh.tunnel);
      setPicked([]);
      top();
      if (fresh.tunnel) sayIfListening(fresh.tunnel);
    },
    finish() {
      setDone(true);
      top();
    },
  };
}
