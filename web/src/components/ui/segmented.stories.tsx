import { useState } from 'react';
import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { Segmented } from './segmented';

const meta = preview.meta({ title: 'Components/Segmented', component: Segmented, args: { label: '', options: [], value: '', onChange: () => {} } });

function Lists() {
  const [value, setValue] = useState<'nation' | 'subtitles'>('nation');
  return (
    <Segmented
      label={t('Liste de mots')}
      options={[
        { value: 'nation', label: t('Liste de Nation') },
        { value: 'subtitles', label: t('Sous-titres') },
      ]}
      value={value}
      onChange={setValue}
    />
  );
}

export const Default = meta.story({ render: () => <Lists /> });
