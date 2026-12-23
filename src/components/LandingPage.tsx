import { useEffect, useRef } from 'react';
import { FaqCtaSection } from './landing/FaqCtaSection';
import { ForBothSidesSection } from './landing/ForBothSidesSection';
import { HeroSection } from './landing/HeroSection';
import { HowItWorksSection } from './landing/HowItWorksSection';
import { PrivacyLimitsSection } from './landing/PrivacyLimitsSection';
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
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = mainRef.current;
    if (!root || typeof IntersectionObserver !== 'function') return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const sections = Array.from(root.querySelectorAll('.landing-section'));
    const pending: Element[] = [];
    const viewportCutoff = window.innerHeight * 0.95;

    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top > viewportCutoff) {
        section.classList.add('landing-section--pending');
        pending.push(section);
      } else {
        section.classList.add('landing-section--revealed');
      }
    }

    if (pending.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('landing-section--pending');
            entry.target.classList.add('landing-section--revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    for (const section of pending) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <main ref={mainRef} id="main-content" className="landing-main">
      <HeroSection
        existingDraft={existingDraft}
        onNavigate={onNavigate}
        onOpenInWorkspace={onOpenInWorkspace}
      />
      <HowItWorksSection />
      <WhatYouGetSection />
      <ForBothSidesSection onNavigate={onNavigate} />
      <PrivacyLimitsSection />
      <FaqCtaSection onNavigate={onNavigate} />
    </main>
  );
}
