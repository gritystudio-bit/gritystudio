import { LandingHeader } from './LandingHeader';
import { LandingHero } from './LandingHero';
import { LandingSolutions } from './LandingSolutions';
import { LandingMethodSegments } from './LandingMethodSegments';
import { LandingContactFooter } from './LandingContactFooter';

interface LandingPageProps {
  isAuthenticated: boolean;
  onGoToPortal: () => void;
}

export function LandingPage({ isAuthenticated, onGoToPortal }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#171717]">
      <LandingHeader isAuthenticated={isAuthenticated} onGoToPortal={onGoToPortal} />
      <main className="flex-1">
        <LandingHero isAuthenticated={isAuthenticated} onGoToPortal={onGoToPortal} />
        <LandingSolutions />
        <LandingMethodSegments />
        <LandingContactFooter isAuthenticated={isAuthenticated} onGoToPortal={onGoToPortal} />
      </main>
    </div>
  );
}
