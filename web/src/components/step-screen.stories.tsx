import preview from '../../.storybook/preview';
import { t } from '../../../lib/i18n.js';
import { EndChoices, StepTop } from './step-screen';
import { Button } from './ui/button';
import { StepMarks } from './ui/step-marks';

const meta = preview.meta({ title: 'Components/Step screen', component: StepTop, args: { href: '#/lacunes', back: 'Lacunes' } });

export const Top = meta.story({ render: (args) => <StepTop {...args} marks={<StepMarks total={6} index={2} label={t('Étape {n} sur {total}', { n: 3, total: 6 })} />} /> });

export const Choices = meta.story({
  render: () => (
    <EndChoices>
      <Button size="lg">{t('Continuer')}</Button>
      <Button size="lg" variant="outline">
        {t('Refaire')}
      </Button>
    </EndChoices>
  ),
});
