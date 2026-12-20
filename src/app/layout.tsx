import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'IDEA VAULT — Your ideas deserve a future.',
  description:
    'Personal knowledge management, idea studio, project execution, and AI-grounded workspace evolved from testStuff.',
  openGraph: {
    title: 'IDEA VAULT — Your ideas deserve a future.',
    description:
      'Capture ideas. Organize knowledge. Discover possibilities. Build something meaningful.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-[#F7F7F9] text-[#111318] dark:bg-[#0E0F12] dark:text-[#F4F5F8] transition-colors duration-200 selection:bg-[#7C5CFF]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
