import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { AccountMenu, VisitorEntry } from './account-menu';

const meta = preview.meta({ title: 'Components/Account menu', component: AccountMenu, args: { email: 'ada@example.com', onLeave: fn() } });

export const Closed = meta.story();

export const Open = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Compte|Account/ }));
  },
});

/** Without an account. */
export const Visitor = meta.story({ render: () => <VisitorEntry /> });
