import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'

import '@/app/globals.css'
import { cn } from '@/lib/utils'
import { Providers } from '@/components/providers'
import { AppSidebar } from '@/components/app-sidebar'
import { Toaster } from '@/components/ui/sonner'
import { DocumentLocale } from '@/components/document-locale'

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://bot.david888.com'

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '888 StockBot - 即時股票圖表與市場分析',
    template: `%s | 888 StockBot`
  },
  description:
    '提供 TradingView 互動式走勢圖、台美股即時報價、多輪市場分析與 2MD 即時連網搜尋。',
  keywords: [
    '888 StockBot',
    'StockBot',
    'AI 股票機器人',
    'TradingView',
    '台股即時報價',
    '美股走勢圖',
    'AI 投資分析',
    '巴菲特分析',
    '2MD 搜尋'
  ],
  authors: [{ name: 'david888.com', url: 'https://david888.com' }],
  creator: 'david888.com',
  publisher: 'david888.com',
  alternates: {
    canonical: 'https://bot.david888.com'
  },
  openGraph: {
    title: '888 StockBot - 即時股票圖表與市場分析',
    description:
      '提供 TradingView 互動式走勢圖、台美股即時報價、多輪市場分析與 2MD 即時連網搜尋。',
    url: 'https://bot.david888.com',
    siteName: '888 StockBot',
    locale: 'zh_TW',
    type: 'website',
    images: [
      {
        url: '/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: '888 StockBot - 即時股票圖表與市場分析'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: '888 StockBot - 即時股票圖表與市場分析',
    description:
      '提供 TradingView 互動式走勢圖、台美股即時報價、多輪市場分析與 2MD 即時連網搜尋。',
    site: '@david888',
    creator: '@david888',
    images: ['/twitter-image.png']
  },
  icons: {
    icon: [
      { url: '/stockbot-logo.png?v=4', sizes: '256x256', type: 'image/png' }
    ],
    shortcut: '/stockbot-logo.png?v=4',
    apple: [{ url: '/apple-touch-icon.png?v=3', sizes: '180x180' }]
  },
  manifest: '/site.webmanifest?v=3',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  }
}

import type { Viewport } from 'next'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFF9E8' },
    { media: '(prefers-color-scheme: dark)', color: '#0C1520' }
  ]
}

interface RootLayoutProps {
  children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: '888 StockBot',
    url: 'https://bot.david888.com',
    description:
      '提供 TradingView 互動式走勢圖、台美股即時報價、多輪市場分析與 2MD 即時連網搜尋。',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    }
  }

  return (
    <html lang="zh-TW" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
        <link rel="describedby" href="/llms.txt" />
        <link
          rel="alternate"
          type="text/markdown"
          href="/llms-full.txt"
          title="Full LLM Documentation"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={cn(
          'font-sans antialiased',
          GeistSans.variable,
          GeistMono.variable
        )}
      >
        <Toaster position="top-center" />
        <Providers
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <DocumentLocale />
          <div className="flex min-h-[100dvh] w-full bg-background">
            <AppSidebar />
            <main className="flex flex-col flex-1 min-w-0 bg-muted/50">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  )
}
