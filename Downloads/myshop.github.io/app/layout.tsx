import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://willnapolini.com'),
  title: 'Will Napolini',
  description: 'Mindset • Skillset • Toolset - Personal portfolio and shop',
  manifest: '/manifest.json',
  // Content Security Policy for static export
  other: {
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co http://localhost:11434 https://api.openai.com https://api.anthropic.com; img-src 'self' data: https:; frame-ancestors 'none';",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Will Napolini',
  },
  icons: {
    icon: '/assets/icons/icon-192x192.png',
    apple: '/assets/icons/icon-192x192.png',
  },
  openGraph: {
    title: 'Will Napolini',
    description: 'Mindset • Skillset • Toolset - Personal portfolio and shop',
    url: 'https://willnapolini.com',
    siteName: 'Will Napolini',
    images: [
      {
        url: '/assets/icons/icon-512x512.png',
        width: 512,
        height: 512,
        alt: 'Will Napolini',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Will Napolini',
    description: 'Mindset • Skillset • Toolset - Personal portfolio and shop',
    images: ['/assets/icons/icon-512x512.png'],
    creator: '@willnapolini',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="app-container min-h-dvh h-dvh overflow-hidden overscroll-none">
            <div className="h-full w-full max-w-md mx-auto px-3 py-3 overflow-y-auto scrollbar-thin">
              {children}
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}