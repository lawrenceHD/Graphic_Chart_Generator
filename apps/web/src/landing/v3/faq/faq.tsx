import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HOME_FAQ_KEYS } from '../../../lib/seo';
import '../pricing/frosted.css';

// Section 10 of the home (PLAN.md): the matter of 14.jpg (black, giant word, smoked glass) for the questions.
// It reads the same `homePage.faq.items` keys as the FAQPage JSON-LD (HOME_FAQ_KEYS), so the two never drift.
// Native details/summary: keyboard and screen readers get the disclosure for free; no heading in summary.

// French typography: a no-break space before ? ! : ; so a mark never wraps alone onto its own line.
const tight = (text: string): string => text.replace(/ ([?!:;])/g, ' $1');

export function Faq() {
  const t = useTranslations('homePage.faq');
  const close = useTranslations('homeClose.faq');
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="frost theme-night relative scroll-mt-24 overflow-hidden bg-black px-4 pt-20 pb-24 text-ink sm:px-6"
    >
      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-16">
        <div className="frost-col flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
          <p
            aria-hidden="true"
            className="frost-word m-0 text-[clamp(3rem,19cqw,8.5rem)] text-white/90"
          >
            {close('word')}
          </p>
          <h2
            id="faq-title"
            className="frost-face m-0 max-w-[22ch] text-xl leading-snug font-medium text-balance text-ink-2"
          >
            {t('title')}
          </h2>
        </div>
        <div className="frost-faq flex flex-col gap-2">
          {HOME_FAQ_KEYS.map((key, index) => (
            <details
              key={key}
              open={index === 0}
              className="frost-glass group rounded-[18px] px-5 sm:px-6"
            >
              <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-4 text-base font-medium text-white sm:text-lg">
                <span>{tight(t(`items.${key}.q`))}</span>
                <span
                  aria-hidden="true"
                  className="frost-plus grid size-9 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15 group-open:bg-white group-open:text-black"
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="frost-answer m-0 max-w-[62ch] pb-6 text-[15px] leading-relaxed text-ink-2">
                {tight(t(`items.${key}.a`))}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
