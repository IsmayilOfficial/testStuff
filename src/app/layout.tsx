import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'testStuff',
  description: 'Testing! - Whatever entries viewer and creator with Tastypie-compatible JSON/XML API',
  openGraph: {
    title: 'testStuff',
    description: 'Testing! - Whatever entries viewer and creator with Tastypie-compatible JSON/XML API',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
