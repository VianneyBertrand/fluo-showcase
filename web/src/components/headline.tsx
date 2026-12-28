import { Highlight } from './ui/highlight';

/** The head of Mots and Phrases, in the two verbs of the app: what was read, what was highlighted. */
export function Headline({ lead, count, rest }: { lead: string; count: string | null; rest: string | null }) {
  return (
    <h1 className="text-headline font-title sm:text-display">
      {lead}
      {rest && (
        <>
          <br />
          {count && (
            <>
              <Highlight>{count}</Highlight>{' '}
            </>
          )}
          {rest}
        </>
      )}
    </h1>
  );
}
