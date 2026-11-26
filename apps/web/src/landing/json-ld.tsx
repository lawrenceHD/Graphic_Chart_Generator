import { headers } from 'next/headers';
import { getLocale, getTranslations } from 'next-intl/server';
import { resolveLocale } from '../i18n/locale';
import { getRuntimeEnv } from '../lib/runtime-env';
import { buildHomeJsonLd, homeFaq, homeFeatures, serialiseJsonLd } from '../lib/seo';

/**
 * Structured data of the home page (02-seo §5). The FAQPage reads the same `homePage.faq.items` keys as the
 * FAQ the page renders (HOME_FAQ_KEYS), so the two cannot drift. The script carries the CSP nonce set by
 * the proxy (ADR-024).
 */
export async function HomeJsonLd({ description }: { readonly description: string }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const t = await getTranslations('homePage');
  const translate = (key: string): string => t(key);
  const data = buildHomeJsonLd({
    url: new URL('/', getRuntimeEnv().APP_URL).toString(),
    description,
    locale: resolveLocale(await getLocale(), null),
    faq: homeFaq(translate),
    features: homeFeatures(translate),
  });
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: serialiseJsonLd(data) }}
    />
  );
}
