import { MemoryRouter } from 'react-router';
import { AppRoutes } from '@/app';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from './app';

/** A whole screen in its frame, at an address, on a few real words. */
export const screenAt = (address: string, data = gapsData()) => (
  <FluoProvider data={data}>
    <MemoryRouter initialEntries={[address]}>
      <AppRoutes />
    </MemoryRouter>
  </FluoProvider>
);
