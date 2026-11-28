import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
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
    <html lang="fr">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  );
}
