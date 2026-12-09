import React from 'react';
import HeroSection from './HeroSection';
import FeatureGrid from './FeatureGrid';
import PricingTable from './PricingTable';
import FAQSection from './FAQSection';
import NewsletterCTA from './NewsletterCTA';

export const LandingPage = () => {
  return (
    <div>
      <HeroSection />
      <FeatureGrid />
      <PricingTable />
      <FAQSection />
      <NewsletterCTA />
    </div>
  );
};

export default LandingPage;
