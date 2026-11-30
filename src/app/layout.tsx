import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { getSiteUrl } from '@/lib/supabase/config';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
  variable: '--font-inter',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'Meme & Sticker Studio',
    template: '%s — Meme & Sticker Studio',
  },
  description:
    'Créez, sauvegardez et partagez vos memes et stickers depuis le navigateur.',
  applicationName: 'Meme & Sticker Studio',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={inter.variable} data-scroll-behavior="smooth">
      <body className="min-h-dvh bg-app font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
