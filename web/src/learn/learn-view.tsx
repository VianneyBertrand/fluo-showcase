import { t } from '../../../lib/i18n.js';
import { awaits } from '../../../lib/learn.js';
import { PageActions } from '@/components/page-actions';
import { StepTop } from '@/components/step-screen';
import { Button } from '@/components/ui/button';
import { StepMarks } from '@/components/ui/step-marks';
import { useStepKeys } from '@/lib/use-step-keys';
import type { Tunnel } from './types';

export const BACK_HREF = '#/lacunes';
export const FORM_ID = 'learn-form';

export interface LearnViewProps {
  tunnel: Tunnel;
  /** The tiles placed so far, for a phrase put back in order. */
  picked: number[];
  onAnswer: (value: string | number) => void;
  onNext: () => void;
  children: React.ReactNode;
}

/** A step of the tunnel in its frame: where the round stands, the step, and the one thing to do next at the foot. */
export function LearnView({ tunnel, picked, onAnswer, onNext, children }: LearnViewProps) {
  const step = tunnel.steps[tunnel.index];
  const waits = awaits(tunnel) as 'next' | 'choice' | 'tiles' | 'text' | 'none';
  useStepKeys({ onChoose: waits === 'choice' ? onAnswer : undefined, onNext: waits === 'next' ? onNext : undefined });
  if (!step) return null;
  const position = t('Étape {n} sur {total}', { n: tunnel.index + 1, total: tunnel.steps.length });
  const last = tunnel.index === tunnel.steps.length - 1;
  let action = null;
  if (step.kind === 'read') action = <Button size="lg" onClick={onNext}>{t('Passer au test')}</Button>;
  else if (tunnel.answered) action = <Button size="lg" onClick={onNext}>{last ? t('Voir le résultat') : t('Continuer')}</Button>;
  else if (step.tiles) {
    action = (
      <Button size="lg" disabled={picked.length !== step.tiles.length} onClick={() => onAnswer(picked.map((i) => step.tiles?.[i]).join(' '))}>
        {t('Vérifier')}
      </Button>
    );
  } else if (!step.options) {
    action = (
      <Button size="lg" type="submit" form={FORM_ID}>
        {t('Vérifier')}
      </Button>
    );
  }
  return (
    <>
      <StepTop href={BACK_HREF} back={t('Lacunes')} marks={<StepMarks total={tunnel.steps.length} index={tunnel.index} label={position} />} />
      <section className="mt-7 pb-8">{children}</section>
      <PageActions score={position}>{action}</PageActions>
    </>
  );
}
