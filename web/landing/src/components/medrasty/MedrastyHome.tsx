'use client';

import { useState } from 'react';

import { DashboardPreviewSection } from './DashboardPreviewSection';
import { FeaturesSection } from './FeaturesSection';
import { HowItWorksSection } from './HowItWorksSection';
import { LoginModal } from './LoginModal';
import { LoginSection } from './LoginSection';
import { MedrastyFooter } from './MedrastyFooter';
import { MedrastyHero } from './MedrastyHero';
import { MedrastyNavbar } from './MedrastyNavbar';
import { PortailsSection } from './PortailsSection';

const MedrastyHome = () => {
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <div className="text-gray-600 antialiased">
      <MedrastyNavbar />
      <MedrastyHero onConnexionClick={() => setLoginOpen(true)} />
      <PortailsSection />
      <HowItWorksSection />
      <DashboardPreviewSection />
      <FeaturesSection />
      <LoginSection />
      <MedrastyFooter />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
};

export { MedrastyHome };
