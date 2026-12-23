import { MedrastyFooter } from './MedrastyFooter';
import { MedrastyHero } from './MedrastyHero';
import { MedrastyNavbar } from './MedrastyNavbar';

const MedrastyHome = () => (
  <div className="min-h-screen text-gray-600 antialiased">
    <MedrastyNavbar />
    <MedrastyHero />
    <MedrastyFooter variant="blue" />
  </div>
);

export { MedrastyHome };
