import preview from '../../.storybook/preview';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { LinkScreen } from './link-screen';
import { SignInScreen } from './sign-in-screen';

const meta = preview.meta({
  title: 'Screens/Sign in',
  component: SignInScreen,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <FluoProvider data={gapsData({ mode: 'visitor' })}>
        <Story />
      </FluoProvider>
    ),
  ],
});

export const AskForLink = meta.story();

export const LinkSent = meta.story({ args: { asked: { email: 'ada@example.com', answer: 'sent' } } });

export const TooManyRequests = meta.story({ args: { asked: { email: 'ada@example.com', answer: 'too-many' } } });

/** The page the e-mail opens. */
export const LinkReceived = meta.story({ render: () => <LinkScreen token="abc" /> });

export const LinkExpired = meta.story({ render: () => <LinkScreen token="abc" outcome="expired" /> });

export const ServerDown = meta.story({ render: () => <LinkScreen token="abc" outcome="unreachable" /> });
