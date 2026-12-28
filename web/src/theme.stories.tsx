import preview from '../.storybook/preview';
import { afraid } from '@/fixtures/words';

const meta = preview.meta({ title: 'Foundations/Tokens' });

// Whole class names: Tailwind reads the sources as text, a name built from parts would not exist.
const SIZES = [
  { name: 'display', use: 'the figure of a screen', className: 'text-display font-title' },
  { name: 'headline', use: 'the same, on a phone', className: 'text-headline font-title' },
  { name: 'title', use: 'the title of a screen', className: 'text-title font-title' },
  { name: 'reading', use: 'English, in serif', className: 'font-serif text-reading' },
  { name: 'lead', use: 'an introduction, a translation', className: 'text-lead' },
  { name: 'body', use: 'everything else', className: 'text-body' },
  { name: 'caption', use: 'a label, a note', className: 'text-caption' },
];

const COLOURS = [
  { name: 'paper', use: 'the page', className: 'bg-paper' },
  { name: 'desk', use: 'the side bar', className: 'bg-desk' },
  { name: 'soft', use: 'a quiet block', className: 'bg-soft' },
  { name: 'rule', use: 'a line between two rows', className: 'bg-rule' },
  { name: 'rule-strong', use: 'the edge of a control', className: 'bg-rule-strong' },
  { name: 'faint', use: 'a drawing, never a text to read', className: 'bg-faint' },
  { name: 'muted', use: 'secondary text', className: 'bg-muted' },
  { name: 'ink', use: 'text, the main button', className: 'bg-ink' },
  { name: 'fluo', use: 'not known yet, nothing else', className: 'bg-fluo' },
  { name: 'learned', use: 'learned since', className: 'bg-learned' },
  { name: 'danger', use: 'an error, a deletion', className: 'bg-danger' },
];

// The steps of 4 px used on screen: a margin, a gap, the height of a control.
const SPACES = [
  { step: 1, px: 4, use: 'between a label and its figure', className: 'w-1' },
  { step: 2, px: 8, use: 'inside a group', className: 'w-2' },
  { step: 3, px: 12, use: 'between two controls', className: 'w-3' },
  { step: 4, px: 16, use: 'the margin of a phone', className: 'w-4' },
  { step: 6, px: 24, use: 'between two columns', className: 'w-6' },
  { step: 8, px: 32, use: 'the margin of a small screen', className: 'w-8' },
  { step: 10, px: 40, use: 'the margin of a computer', className: 'w-10' },
  { step: 11, px: 44, use: 'the smallest height to touch on a phone', className: 'w-11' },
];

export const Spacing = meta.story({
  render: () => (
    <ul className="grid gap-3">
      {SPACES.map(({ step, px, use, className }) => (
        <li key={step} className="flex items-center gap-3">
          <span className="flex w-12 shrink-0">
            <span className={`h-4 bg-ink ${className}`} />
          </span>
          <span>
            {step}: {px} px <span className="text-muted">{use}</span>
          </span>
        </li>
      ))}
    </ul>
  ),
});

export const TextSizes = meta.story({
  render: () => (
    <dl className="grid gap-6">
      {SIZES.map(({ name, use, className }) => (
        <div key={name}>
          <dt className="text-caption text-muted">
            {name}: {use}
          </dt>
          <dd lang="en" className={className}>
            {afraid.examples?.[0]?.en}
          </dd>
        </div>
      ))}
    </dl>
  ),
});

export const Colours = meta.story({
  render: () => (
    <ul className="grid gap-3">
      {COLOURS.map(({ name, use, className }) => (
        <li key={name} className="flex items-center gap-3">
          <span className={`size-10 rounded-control border border-rule-strong ${className}`} />
          <span>
            {name} <span className="text-muted">{use}</span>
          </span>
        </li>
      ))}
    </ul>
  ),
});
