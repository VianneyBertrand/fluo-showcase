import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { DashboardScreen } from './dashboard-screen';

const meta = preview.meta({ title: 'Screens/Dashboard', component: DashboardScreen, parameters: { layout: 'fullscreen' } });

export const Default = meta.story({ render: () => screenAt('/') });
