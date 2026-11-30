'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import Link from 'next/link';
import { Menu, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CreateDesignMenu } from './CreateDesignMenu';
import { IconButton } from '@/components/ui/IconButton';
import { messages } from '@/config/messages.fr.ts';
import { useBreakpoint } from '@/hooks/use-breakpoint.ts';
import { cn } from '@/lib/utils/cn';

const LINKS = [
  { href: '/modeles', label: messages['nav.models'] },
  { href: '/stickers', label: messages['nav.stickers'] },
  { href: '/editeur?format=meme-carre', label: messages['nav.createMeme'] },
] as const;

const ACCOUNT_LINKS = [
  { href: '/login', label: messages['nav.login'] },
  { href: '/register', label: messages['nav.register'] },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { mode } = useBreakpoint();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-[var(--z-header)] bg-surface transition-shadow',
        scrolled ? 'border-b border-line shadow-e1' : 'border-b border-transparent'
      )}
    >
      <div className="mx-auto flex h-[var(--site-header-h)] max-w-[1200px] items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={messages['site.logo']}
          className="flex min-w-0 items-center gap-2 font-bold text-ink"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-on-brand">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <span className="truncate text-sm sm:text-md">{messages['site.name']}</span>
        </Link>

        <nav
          aria-label={messages['nav.main']}
          className="mx-auto hidden items-center gap-1 lg:flex"
        >
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-base font-medium text-ink hover:text-primary hover:underline hover:decoration-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <CreateDesignMenu compact={mode === 'mobile'} />
          <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogPrimitive.Trigger asChild>
              <IconButton label={messages['nav.menu']} className="lg:hidden">
                <Menu aria-hidden="true" className="size-5" />
              </IconButton>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay
                className="fixed inset-0 z-[var(--z-modal)] bg-overlay lg:hidden"
                onClick={() => setMenuOpen(false)}
              />
              <DialogPrimitive.Content
                aria-label={messages['nav.mobile']}
                className="fixed inset-y-0 right-0 z-[var(--z-modal)] flex w-[88vw] max-w-sm flex-col gap-1 bg-surface p-4 text-ink shadow-e4 lg:hidden"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-lg font-semibold">{messages['nav.menu']}</span>
                  <DialogPrimitive.Close asChild>
                    <IconButton label={messages['common.close']}>
                      <X aria-hidden="true" className="size-5" />
                    </IconButton>
                  </DialogPrimitive.Close>
                </div>
                {[...LINKS, ...ACCOUNT_LINKS].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-14 items-center rounded-md px-3 text-md font-medium hover:bg-surface-hover"
                  >
                    {link.label}
                  </Link>
                ))}
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
        </div>
      </div>
    </header>
  );
}
