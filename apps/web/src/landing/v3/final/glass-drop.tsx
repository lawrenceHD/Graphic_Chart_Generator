import { CreditCard, LogIn, ShieldCheck, Tag, Upload, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Halo } from './halo';
import '../pricing/frosted.css';
import './glass-drop.css';

// Section 11 of the home (PLAN.md, source 4.jpg): halo, pill, title, a glass card whose field leads to the
// logo drop of /start, three round icon links under it, the giant outline word cut at the bottom. The upload
// itself lives on /start (validation, sanitising); this card only leads there.

const LINKS = [
  { href: '/tarifs', key: 'pricing', Icon: Tag },
  { href: '/connexion', key: 'login', Icon: LogIn },
  { href: '/inscription', key: 'signup', Icon: UserPlus },
] as const;

const FACTS = [
  { key: 'card', Icon: CreditCard },
  { key: 'export', Icon: Upload },
  { key: 'logo', Icon: ShieldCheck },
] as const;

export function GlassDrop() {
  const t = useTranslations('homeClose.final');
  return (
    <section
      id="commencer"
      aria-labelledby="commencer-title"
      className="frost theme-night relative isolate scroll-mt-24 overflow-hidden bg-black px-4 pt-28 text-ink sm:px-6"
    >
      <Halo />
      <div className="relative z-10 mx-auto flex max-w-[620px] flex-col items-center text-center">
        <span className="frost-glass inline-flex min-h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-white">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--brand)]" />
          {t('pill')}
        </span>
        <h2
          id="commencer-title"
          className="frost-face m-0 mt-5 text-[clamp(2.75rem,8vw,5.25rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-balance text-white"
        >
          {t('title')}
        </h2>
        <div className="frost-glass relative mt-3 w-full rounded-[26px] px-5 py-9 sm:mt-4 sm:px-12 sm:py-11">
          <p className="frost-face m-0 text-[clamp(1.35rem,3vw,1.75rem)] font-normal tracking-[-0.02em] text-balance text-white">
            {t('cardTitle')}
          </p>
          <p className="mx-auto mt-3 mb-0 max-w-[46ch] text-sm leading-relaxed text-pretty text-ink-2">
            {t('cardBody')}
          </p>
          <Link
            href="/start"
            className="group mx-auto mt-7 flex max-w-[524px] flex-col items-stretch gap-2 rounded-[26px] no-underline sm:min-h-12 sm:flex-row sm:items-center sm:gap-3"
          >
            <span className="drop-field flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-left text-sm text-ink-2 transition-shadow">
              <Upload aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{t('formats')}</span>
            </span>
            <span
              className="frost-button inline-flex min-h-12 shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold"
              data-primary=""
            >
              {t('cta')}
            </span>
          </Link>
          <ul className="m-0 mt-6 flex list-none flex-wrap justify-center gap-x-5 gap-y-2 p-0 text-xs text-ink-2">
            {FACTS.map(({ key, Icon }) => (
              <li key={key} className="flex items-center gap-1.5">
                <Icon aria-hidden="true" className="size-3.5" />
                {t(`facts.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label={t('linksLabel')} className="mt-5">
          <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">
            {LINKS.map(({ href, key, Icon }) => (
              <li key={key}>
                <Link
                  href={href}
                  className="frost-glass inline-flex min-h-11 items-center gap-2 rounded-[12px] px-4 text-sm text-white no-underline transition-colors hover:text-ink-2"
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p
        aria-hidden="true"
        className="drop-word relative m-0 -mb-[0.22em] mt-16 text-center text-[clamp(6rem,26vw,24rem)] whitespace-nowrap select-none"
      >
        {t('word')}
      </p>
    </section>
  );
}
