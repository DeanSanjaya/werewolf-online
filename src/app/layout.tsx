import type { Metadata, Viewport } from 'next';
import { Cinzel, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
});

const cinzel = Cinzel({
  variable: '--font-cinzel',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Werewolf Online — Social Deduction Multiplayer',
  description:
    'Main game Werewolf multiplayer bareng teman langsung dari browser. Tanpa install aplikasi, invite lewat QR Code, responsif di HP dan desktop.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/logo.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#090d16',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${jakarta.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-[#090d16] font-sans text-slate-100 selection:bg-amber-400/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
