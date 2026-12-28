import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import CookieConsentBanner from '@/components/CookieConsentBanner';

const poppins = Poppins({
  weight: ['300', '400', '500', '600'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.hostelconnectug.com'),
  title: {
    default: 'Hostel Connect Uganda | University Hostel Marketplace',
    template: '%s | Hostel Connect Uganda',
  },
  description:
    'Verified student hostels near Makerere, MUBS, Kyambogo, UCU, and KIU. Book directly with verified custodians and campus brokers across Uganda.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_UG',
    url: 'https://www.hostelconnectug.com',
    siteName: 'Hostel Connect Uganda',
    title: 'Hostel Connect Uganda | Verified University Hostels',
    description:
      'Find and book verified student hostels near Makerere, MUBS, Kyambogo, UCU, and KIU with trusted custodians and campus brokers.',
    images: [
      {
        url: '/WEB%20BANNER%201.png',
        width: 1200,
        height: 630,
        alt: 'Hostel Connect Uganda - University Hostel Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hostel Connect Uganda | Verified University Hostels',
    description:
      'Find and book verified student hostels near Makerere, MUBS, Kyambogo, UCU, and KIU.',
    images: ['/WEB%20BANNER%201.png'],
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={poppins.variable}>
      <head>
        {/* FontAwesome 6 CDN for all system icons */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          integrity="sha512-DTOQO9RWCH3ppGqcWaEA1BIZOC6xxalwEsw9c2QQeAIftl+Vegovlnee1c9QX4TctnWMn13TZye+giMm8e2LwA=="
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      </head>
      <body className="min-h-screen bg-slate-50 flex flex-col antialiased text-slate-900 font-sans">
        <AuthProvider>
          {children}
          <CookieConsentBanner />
        </AuthProvider>
      </body>
    </html>
  );
}
