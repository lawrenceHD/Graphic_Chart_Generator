import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import en from '../../messages/en.json' with { type: 'json' };
import fr from '../../messages/fr.json' with { type: 'json' };
import productEn from '../../messages/product.en.json' with { type: 'json' };
import productFr from '../../messages/product.fr.json' with { type: 'json' };
import homeCloseEn from '../../messages/home-close.en.json' with { type: 'json' };
import homeCloseFr from '../../messages/home-close.fr.json' with { type: 'json' };
import homeStageEn from '../../messages/home-stage.en.json' with { type: 'json' };
import homeStageFr from '../../messages/home-stage.fr.json' with { type: 'json' };
import homeStoryEn from '../../messages/home-story.en.json' with { type: 'json' };
import homeStoryFr from '../../messages/home-story.fr.json' with { type: 'json' };
import { LOCALE_COOKIE, resolveLocale, type Locale } from './locale';

// product.* holds the namespaces of the product screens (home, pricing, auth, dashboard); home-*.*
// the home page sections (homeStage, homeStory, homeClose). Distinct top-level names, so merging
// never overrides a studio message.
const MESSAGES = {
  fr: { ...fr, ...productFr, ...homeStageFr, ...homeStoryFr, ...homeCloseFr },
  en: { ...en, ...productEn, ...homeStageEn, ...homeStoryEn, ...homeCloseEn },
} satisfies Record<Locale, object>;

// No locale segment in the URLs (French routes, 09 §7): the locale comes from the saved choice,
// then the browser languages.
export default getRequestConfig(async () => {
  const locale = resolveLocale(
    (await cookies()).get(LOCALE_COOKIE)?.value,
    (await headers()).get('accept-language'),
  );
  return { locale, messages: MESSAGES[locale] };
});
