import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { SkipLink } from '../components/skip-link';
import { THEME_COOKIE, parseThemePreference, themeAttribute } from '../theme/preference';
import { PreferencesProvider } from '../ui/preferences';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common');
  return {
    title: { default: t('appName'), template: `%s · ${t('appName')}` },
    description: t('description'),
  };
}

// The two faces of the first screen, preloaded (02-seo §8): the display face of the h1 and the body face,
// latin subset only, the same Fontsource files the CSS already serves (no new font). next/font adds the
// preload link and a size-adjusted local fallback, so the swap does not shift the layout. Every other
// face, and the other subsets, still load on demand from styles/fonts.css.
const displayFace = localFont({
  src: '../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-display-preloaded',
  adjustFontFallback: 'Arial',
});
const bodyFace = localFont({
  src: '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  variable: '--font-sans-preloaded',
  adjustFontFallback: 'Arial',
});

// Every page is rendered per request so Next.js can apply the CSP nonce (ADR-024). The theme is
// rendered on the server from the cookie: no inline script, no flash of the wrong theme. Each screen
// (landing, start, studio) draws its own chrome and its own <main id="contenu">.
export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  const locale = await getLocale();
  const theme = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang={locale}
      data-theme={themeAttribute(theme)}
      className={`${displayFace.variable} ${bodyFace.variable}`}
    >
      <body className="min-h-dvh font-sans antialiased">
        <NextIntlClientProvider>
          <PreferencesProvider initialTheme={theme}>
            <SkipLink />
            {children}
          </PreferencesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
