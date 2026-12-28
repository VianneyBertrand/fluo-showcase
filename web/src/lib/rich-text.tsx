import { Fragment, type ReactNode } from 'react';

/** With a capturing group, split() keeps what it captured at the odd places. */
const holes = (text: string, slots: Record<string, ReactNode>) =>
  text.split(/\{(\w+)\}/).map((part, i) => <Fragment key={i}>{i % 2 ? slots[part] : part}</Fragment>);

/** A translated text whose {holes} are filled with elements: t() alone can only fill them with text. <strong> is kept. */
export function RichText({ text, slots }: { text: string; slots: Record<string, ReactNode> }) {
  return text.split(/<strong>(.*?)<\/strong>/).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-ink">
        {holes(part, slots)}
      </strong>
    ) : (
      <Fragment key={i}>{holes(part, slots)}</Fragment>
    ),
  );
}
