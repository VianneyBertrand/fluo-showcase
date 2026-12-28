import preview from '../../.storybook/preview';
import { Logo } from './logo';

const meta = preview.meta({ title: 'Components/Logo', component: Logo });

export const Whole = meta.story({ args: { className: 'text-headline' } });

/** In the sidebar: the f alone between 641 and 1100 px. */
export const InSidebar = meta.story({ args: { folded: true, className: 'text-reading lg:text-title' } });
