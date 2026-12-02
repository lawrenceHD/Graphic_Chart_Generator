import { MAIN_ID } from '../components/skip-link-id';
import { listExamples } from './example-source';
import { BrandProvider } from './home/brand-context';
import { BrandScope } from './home/brand/brand-scope';
import { GlassDeliverables } from './v3/deliverables/glass-deliverables';
import { Faq } from './v3/faq/faq';
import { GlassDrop } from './v3/final/glass-drop';
import { ChromeFooter } from './v3/footer/chrome-footer';
import { FanHero } from './v3/hero/fan-hero';
import { CurvedCarousel } from './v3/inside/curved-carousel';
import { VerbManifesto } from './v3/manifesto/verb-manifesto';
import { PinnedMethod } from './v3/method/pinned-method';
import { MockupWall } from './v3/mockups/mockup-wall';
import { BackToTop } from './v3/nav/back-to-top';
import { PillNav } from './v3/nav/pill-nav';
import { NodePipeline } from './v3/pipeline/node-pipeline';
import { FrostedPricing } from './v3/pricing/frosted-pricing';
import { ProofDashboard } from './v3/proof/proof-dashboard';

// Home v3: every section reproduces one image of the owner's inspiration folder
// (docs/team/redesign/home-v3/PLAN.md). DOM order = reading order. Every page and mockup shown is
// drawn by the studio's own renderers for the chosen example brand.
export function Landing() {
  const examples = listExamples();
  return (
    <BrandProvider examples={examples}>
      <BrandScope className="min-h-dvh overflow-x-clip bg-canvas text-ink">
        <PillNav />
        <main id={MAIN_ID} tabIndex={-1} className="focus:outline-none">
          <FanHero />
          <VerbManifesto />
          <PinnedMethod />
          <NodePipeline />
          <CurvedCarousel />
          <MockupWall />
          <ProofDashboard />
          <GlassDeliverables />
          <FrostedPricing />
          <Faq />
          <GlassDrop />
        </main>
        <ChromeFooter />
        <BackToTop />
      </BrandScope>
    </BrandProvider>
  );
}
