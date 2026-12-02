import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ExampleLinks } from './example-links';
import './chrome-footer.css';

// Section 12 of the home (PLAN.md, source: the Resend footer): the name in chrome, cut by a horizon, then a
// left block (tagline, status pill) and four columns of real links. The pill states a fact (open beta, trial
// without account), never a live service status we do not measure.

const LINK =
  'inline-flex min-h-8 items-center text-sm text-ink-2 no-underline transition-colors hover:text-white';

function Column({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-3">
      <h2 className="m-0 text-sm font-medium text-white">{title}</h2>
      {children}
    </nav>
  );
}

export function ChromeFooter() {
  const t = useTranslations('homeClose.footer');
  const site = useTranslations('site');
  const page = [
    { href: '#pipeline', label: t('pipeline') },
    { href: '#tarifs', label: t('pricing') },
    { href: '#faq', label: t('faq') },
    { href: '#commencer', label: t('start') },
  ];
  const product = [
    { href: '/start', label: site('try') },
    { href: '/tarifs', label: site('pricing') },
  ];
  const account = [
    { href: '/connexion', label: site('login') },
    { href: '/inscription', label: site('signup') },
    { href: '/projets', label: site('projects') },
  ];
  return (
    <footer className="theme-night relative overflow-hidden bg-black pb-14 text-ink">
      <div aria-hidden="true" className="chrome-fit relative w-full pt-24 select-none">
        <div className="relative h-[calc(30cqw*0.62)] overflow-hidden">
          <p className="chrome-word m-0 text-center text-[30cqw] whitespace-nowrap">Charta</p>
          <p className="chrome-word chrome-sheen absolute inset-x-0 top-0 m-0 text-center text-[30cqw] whitespace-nowrap">
            Charta
          </p>
        </div>
        <div className="chrome-horizon relative h-24" />
      </div>

      <div className="mx-auto grid max-w-[1240px] gap-12 px-6 pt-6 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))]">
        <div className="flex max-w-[34ch] flex-col items-start gap-4">
          <p className="m-0 text-sm leading-relaxed text-ink-2">{site('footerTagline')}</p>
          <Link
            href="/start"
            className="inline-flex min-h-8 items-center gap-2 rounded-[8px] bg-white/[0.07] px-3 text-xs text-white no-underline ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]"
          >
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-success shadow-[0_0_6px_var(--success)]"
            />
            {t('status')}
          </Link>
          <p className="m-0 text-xs text-ink-3">{site('rights')}</p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-4">
          <Column title={t('page')}>
            {page.map((entry) => (
              <a key={entry.href} href={entry.href} className={LINK}>
                {entry.label}
              </a>
            ))}
          </Column>
          <Column title={site('footerProduct')}>
            {product.map((entry) => (
              <Link key={entry.href} href={entry.href} className={LINK}>
                {entry.label}
              </Link>
            ))}
          </Column>
          <Column title={site('footerAccount')}>
            {account.map((entry) => (
              <Link key={entry.href} href={entry.href} className={LINK}>
                {entry.label}
              </Link>
            ))}
          </Column>
          <Column title={t('examples')}>
            <ExampleLinks />
            <p className="m-0 text-xs text-ink-3">{t('examplesNote')}</p>
          </Column>
        </div>
      </div>
    </footer>
  );
}
