'use client';

import { useRouter } from 'next/navigation';
import {
  FolderOpen,
  Heart,
  LayoutDashboard,
  LogOut,
  Shapes,
  Sparkles,
} from 'lucide-react';
import { messages } from '@/config/messages.fr.ts';
import { signOut } from '@/features/auth/actions';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/Menu';

const LINKS = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/editor/meme', label: 'Meme Maker', icon: Sparkles },
  { href: '/editor/sticker', label: 'Sticker Maker', icon: Shapes },
  { href: '/my-creations', label: 'Mes créations', icon: FolderOpen },
  { href: '/favorites', label: 'Favoris', icon: Heart },
] as const;

type AccountMenuProps = {
  email: string;
  activeHref: string;
};

/** Menu de session de la barre supérieure, rendu côté client. */
export function AccountMenu({ email, activeHref }: AccountMenuProps) {
  const router = useRouter();

  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          type="button"
          aria-label={messages['top.account']}
          title={email}
          className="inline-flex h-9 max-w-44 items-center gap-2 rounded-md px-2 text-xs text-muted hover:bg-surface-hover hover:text-ink"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-tint text-2xs font-bold text-brand-700">
            {email.slice(0, 1).toUpperCase()}
          </span>
          <span className="truncate">{email}</span>
        </button>
      </MenuTrigger>
      <MenuContent align="end" className="w-[240px]">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <MenuItem
            key={href}
            icon={<Icon className="h-4 w-4" />}
            aria-current={href === activeHref ? 'page' : undefined}
            onSelect={() => router.push(href)}
          >
            {label}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem icon={<LogOut className="h-4 w-4" />} onSelect={() => void signOut()}>
          {messages['nav.signOut']}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
