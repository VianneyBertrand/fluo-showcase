import { Fragment } from 'react';

/** A pronunciation with the part a line of the lesson talks about on a grey ground (not the highlighter). */
export function Ipa({ marks }: { marks: { text: string; marked: boolean }[] }) {
  return (
    <span className="font-phonetic text-muted">
      /
      {marks.map((mark, i) => (
        <Fragment key={i}>{mark.marked ? <span className="rounded-tag bg-press text-ink">{mark.text}</span> : mark.text}</Fragment>
      ))}
      /
    </span>
  );
}
