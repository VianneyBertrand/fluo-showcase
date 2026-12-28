import type { ReactNode } from 'react';
import { LanguageSwitch } from '@/components/language-switch';
import { Logo } from '@/components/logo';

/** The screens of the sign-in: the navigation steps aside, the form stands alone. */
export function SignInPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="px-4 pb-10">
      <div className="mx-auto mt-34 grid max-w-85 gap-3.5">
        <Logo className="mb-0.5 ml-1.5 justify-self-start text-headline" />
        <h1 className="text-headline font-title text-balance">{title}</h1>
        {children}
        <LanguageSwitch className="-ml-2 justify-self-start" />
      </div>
    </main>
  );
}

/** What went wrong, read at once by a screen reader. Its line is kept when empty: nothing moves. */
export function FormError({ children }: { children?: string }) {
  return (
    <p role="alert" className="min-h-5.5 text-danger">
      {children}
    </p>
  );
}
