import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'COHDARP SafeSpace — Digital Abuse Reporting & Safety Platform',
  icons: {
    icon: '/assets/cohdarp-logo.png',
    apple: '/assets/cohdarp-logo.png',
  },
  description:
    'An accessible and secure platform to document online abuse, preserve digital evidence and find the guidance you need to take the next step.',
  openGraph: {
    title: 'COHDARP SafeSpace — Digital Abuse Reporting & Safety Platform',
    description:
      'An accessible and secure platform to document online abuse, preserve digital evidence and find the guidance you need to take the next step.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F7F8FA] text-[#1A2A4A] antialiased selection:bg-[#2EC4B6]/30 selection:text-[#1A2A4A]">
        {children}
      </body>
    </html>
  );
}
