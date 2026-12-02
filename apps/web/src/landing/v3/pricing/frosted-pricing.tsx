import { Check, Info } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PLANS, type Plan } from '../../pricing-plans';
import { Rise } from './rise';
import './frosted.css';

// Section 9 of the home (PLAN.md, source 14.jpg): the giant word "Pricing" behind three smoked-glass cards,
// the white button on the middle one. Prices and features come from landing/pricing-plans.ts; nothing is
// invented. No yearly prices exist, so the shot's monthly/yearly switch becomes the honest note on prices.

function PlanCard({ plan }: { readonly plan: Plan }) {
  const t = useTranslations('pricing');
  const close = useTranslations('homeClose.pricing');
  const name = t(`plans.${plan.id}.name`);
  const href = plan.available ? '/inscription' : '/tarifs';
  return (
    <li className="frost-glass flex flex-col gap-7 rounded-[18px] p-6 sm:p-7">
      <div className="flex flex-col gap-3">
        <h3 className="m-0 text-sm font-medium text-ink-2">{name}</h3>
        <p className="frost-face m-0 flex flex-wrap items-baseline gap-x-1 text-[clamp(2rem,3.2vw,2.75rem)] leading-none font-semibold tracking-[-0.03em] text-white tabular">
          {plan.price === null ? t('free') : t('perMonth', { price: plan.price })}
          <span className="text-[0.62em] font-normal text-ink-2">/{t('perMonthUnit')}</span>
        </p>
        <p className="m-0 text-xs text-ink-2">
          {plan.priceToValidate ? t('toValidate') : t('freeCaption')}
        </p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        <li className="flex items-start gap-3 text-sm text-white">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/12 ring-1 ring-white/15">
            <Check aria-hidden="true" className="size-3 text-white" strokeWidth={3} />
          </span>
          {plan.projects === null
            ? t('projects.unlimited')
            : t('projects.limited', { count: plan.projects })}
        </li>
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-ink-2">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/12 ring-1 ring-white/15">
              <Check aria-hidden="true" className="size-3 text-white" strokeWidth={3} />
            </span>
            {t(`feature.${feature}`)}
          </li>
        ))}
      </ul>
      <Link
        href={href}
        data-primary={plan.highlighted ? '' : undefined}
        className="frost-button mt-auto inline-flex min-h-12 items-center justify-center rounded-[14px] px-6 text-sm font-semibold no-underline transition-colors"
      >
        {plan.available ? t('cta') : close('details', { plan: name })}
      </Link>
    </li>
  );
}

export function FrostedPricing() {
  const t = useTranslations('homeClose.pricing');
  const pricing = useTranslations('pricing');
  return (
    <section
      id="tarifs"
      aria-labelledby="tarifs-title"
      className="frost theme-night relative scroll-mt-24 overflow-hidden bg-black px-4 pt-24 pb-24 text-ink [--word:clamp(5.5rem,23vw,21rem)] sm:px-6 lg:pt-32"
    >
      <div className="mx-auto flex max-w-[1180px] flex-col items-center">
        <h2
          id="tarifs-title"
          className="frost-word m-0 text-center text-[length:var(--word)] whitespace-nowrap"
        >
          {t('word')}
        </h2>
        <Rise className="relative z-10 -mt-[calc(var(--word)*0.36)] w-full">
          <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-3">
            {PLANS.map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </ul>
        </Rise>
        <div className="mt-8 flex w-full flex-col items-center gap-6 md:flex-row md:justify-between">
          <p className="m-0 flex max-w-[60ch] items-start gap-3 text-sm text-ink-2">
            <span className="grid h-5 w-9 shrink-0 items-center rounded-full bg-white px-0.5">
              <span className="grid size-4 place-items-center rounded-full bg-black">
                <Info aria-hidden="true" className="size-3 text-white" />
              </span>
            </span>
            <span>
              {t('lead')} {pricing('hypothesis')}
            </span>
          </p>
          <Link
            href="/tarifs"
            className="frost-button inline-flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-medium no-underline"
          >
            {t('all')}
          </Link>
        </div>
      </div>
    </section>
  );
}
