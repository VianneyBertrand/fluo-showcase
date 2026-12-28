import preview from '../../.storybook/preview';
import { gapsData } from '@/fixtures/app';
import { screenAt } from '@/fixtures/screen';
import { AppShell } from './app-shell';

const meta = preview.meta({ title: 'Components/App shell', component: AppShell, parameters: { layout: 'fullscreen' }, args: { current: 'gaps', gapCount: '', gapCountLabel: '', children: null } });

/** Without an account: the answers stay on this device. */
export const Visitor = meta.story({ render: () => screenAt('/lacunes', gapsData({ mode: 'visitor' })) });

export const SignedIn = meta.story({ render: () => screenAt('/lacunes', gapsData({ mode: 'account' })) });

/** Signing out sends the last answers first: when the server does not take them, the account stays open and says why. */
export const SaveFailed = meta.story({
  render: () => screenAt('/lacunes', gapsData({ mode: 'account', save: async () => ({ ok: false, status: 500 }) })),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'afraid' }));
    await userEvent.click(await canvas.findByRole('button', { name: /I already know it|Je le connais/ }));
    await userEvent.click(canvas.getByRole('button', { name: /^(Compte|Account)$/ }));
    await userEvent.click(canvas.getByRole('button', { name: /Se déconnecter|Sign out/ }));
  },
});
