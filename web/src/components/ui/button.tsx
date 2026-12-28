import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// From shadcn (https://ui.shadcn.com/docs/components/base/button), with Fluo's variants and tokens.
// A link that looks like a button is a real <a className={buttonVariants()}>: it goes somewhere, a button does something.
export const buttonVariants = cva('inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition disabled:pointer-events-none disabled:opacity-35', {
  variants: {
    variant: {
      /** The next thing to do: one per screen. */
      primary: 'rounded-button bg-ink font-semibold text-paper hover:opacity-85',
      outline: 'rounded-control border border-rule-strong font-medium hover:bg-hover',
      quiet: 'rounded-control font-medium text-muted hover:bg-hover hover:text-ink',
    },
    size: {
      sm: 'h-8 px-3',
      md: 'h-9 px-4',
      lg: 'h-12 px-5 sm:h-11',
      icon: 'size-10 sm:size-8',
    },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export function Button({ className, variant, size, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
