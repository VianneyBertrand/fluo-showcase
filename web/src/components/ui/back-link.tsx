import type { ReactNode } from 'react';
import { buttonVariants } from './button';
import { Icon } from './icon';
import { cn } from '@/lib/utils';

/** Back to the screen above, named after it. The negative margin puts the arrow on the edge of the column. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={cn(buttonVariants({ variant: 'quiet' }), '-ml-2.5 h-11 gap-1 px-2.5')}>
      <Icon name="back" />
      {children}
    </a>
  );
}
