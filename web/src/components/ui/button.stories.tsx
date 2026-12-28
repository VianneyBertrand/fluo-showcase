import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { Button, buttonVariants } from './button';
import { Icon } from './icon';

const meta = preview.meta({ title: 'Components/Button', component: Button, args: { onClick: fn() } });

export const Primary = meta.story({ render: (args) => <Button {...args}>{t('Apprendre')}</Button> });

export const Outline = meta.story({ args: { variant: 'outline', size: 'sm' }, render: (args) => <Button {...args}>{t('Je le connais déjà')}</Button> });

export const Large = meta.story({ args: { size: 'lg' }, render: (args) => <Button {...args}>{t('Continuer')}</Button> });

export const Disabled = meta.story({ args: { disabled: true }, render: (args) => <Button {...args}>{t('Continuer')}</Button> });

export const IconOnly = meta.story({
  args: { variant: 'quiet', size: 'icon' },
  render: (args) => (
    <Button {...args} aria-label={t('Fermer la fiche')}>
      <Icon name="close" />
    </Button>
  ),
});

/** It goes to another screen: a real link, dressed as a button. */
export const AsLink = meta.story({
  render: () => (
    <a href="#/lacunes" className={buttonVariants()}>
      {t('Apprendre')}
    </a>
  ),
});
