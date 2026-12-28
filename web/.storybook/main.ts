import { defineMain } from '@storybook/react-vite/node';

// Source: https://storybook.js.org/docs/api/csf/csf-next
export default defineMain({
  framework: { name: '@storybook/react-vite', options: { builder: { viteConfigPath: 'vite.config.ts' } } }, // the app's own
  // The order of the sidebar is the order of the files found: welcome, foundations, components, screens.
  stories: ['../src/**/*.mdx', '../src/*.stories.tsx', '../src/components/**/*.stories.tsx', '../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  // The fonts, at the same address as on the site.
  staticDirs: [
    { from: '../../public/fonts', to: '/fonts' },
    { from: '../../public/fonts.css', to: '/fonts.css' },
    // What the screens fetch when they open: the tests and the pronunciations.
    { from: '../../data/b2.json', to: '/data/b2.json' },
    { from: '../../data/c1.json', to: '/data/c1.json' },
    { from: '../../data/pronunciations.json', to: '/data/pronunciations.json' },
  ],
  core: { disableTelemetry: true },
});
