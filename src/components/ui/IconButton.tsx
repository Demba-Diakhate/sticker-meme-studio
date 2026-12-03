import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Button } from './Button';

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  /** Libellé accessible obligatoire : les boutons icône n'ont pas de texte visible. */
  label: string;
  children: ReactNode;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ label, children, title, ...props }, ref) {
    return (
      <Button ref={ref} variant="icon" aria-label={label} title={title ?? label} {...props}>
        {children}
      </Button>
    );
  }
);
