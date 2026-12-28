import { createCn } from 'cn/config';

// Joins Tailwind classes, the last one winning. shadcn components import it from here.
// Source: https://ui.shadcn.com/docs/installation/manual
// It must know the names of our own tokens (theme.css): "text-title" would pass for a colour, and "text-muted" after it
// would remove the size. utils.test.ts fails when one is missing.
// Source: https://github.com/shadcn-ui/cn#custom-themes
export const cn = createCn({
  extend: {
    theme: {
      text: ['caption', 'body', 'lead', 'reading', 'title', 'headline', 'display'],
      'font-weight': ['title'],
      radius: ['tag', 'control', 'button', 'card', 'sheet'],
      shadow: ['card', 'control'],
    },
  },
});
