import { ScrollProgressBar } from './ui';
import { FaqCtaSection } from './landing/FaqCtaSection';
import { ForBothSidesSection } from './landing/ForBothSidesSection';
import { HeroSection } from './landing/HeroSection';
import { HowItWorksSection } from './landing/HowItWorksSection';
import { PrivacyLimitsSection } from './landing/PrivacyLimitsSection';
import { ProblemSection } from './landing/ProblemSection';
import { WhatYouGetSection } from './landing/WhatYouGetSection';

interface LandingPageProps {
  existingDraft: string;
  onNavigate: (path: string) => void;
  onOpenInWorkspace: (text: string) => void;
}

export function LandingPage({
  existingDraft,
  onNavigate,
  onOpenInWorkspace,
}: LandingPageProps) {
  return (
    <main id="main-content" className="landing-main">
      <ScrollProgressBar />
      <HeroSection
        existingDraft={existingDraft}
        onNavigate={onNavigate}
        onOpenInWorkspace={onOpenInWorkspace}
      />
      <ProblemSection />
      <HowItWorksSection />
      <WhatYouGetSection />
      <ForBothSidesSection onNavigate={onNavigate} />
      <PrivacyLimitsSection />
      <FaqCtaSection onNavigate={onNavigate} />
    </main>
  );
}
