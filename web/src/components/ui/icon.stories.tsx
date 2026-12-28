import preview from '../../../.storybook/preview';
import { Icon, type IconName } from './icon';

const meta = preview.meta({ title: 'Components/Icon', component: Icon, args: { name: 'back' } });

const NAMES: IconName[] = ['back', 'close', 'speaker', 'home', 'words', 'phrases', 'gaps', 'sounds', 'tests', 'person'];

export const All = meta.story({
  render: () => (
    <ul className="flex flex-wrap gap-8">
      {NAMES.map((name) => (
        <li key={name} className="grid justify-items-center gap-2 text-caption text-muted">
          <Icon name={name} className="text-ink" />
          {name}
        </li>
      ))}
    </ul>
  ),
});
