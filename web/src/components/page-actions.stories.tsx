import { Button } from './ui/button';
import preview from '../../.storybook/preview';
import { PageActions } from './page-actions';

const meta = preview.meta({ title: 'Components/Page actions', component: PageActions, args: { score: '2 · 98', children: <Button>OK</Button> } });

export const Default = meta.story();
