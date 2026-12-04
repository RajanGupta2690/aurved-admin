import { Link } from 'react-router-dom';
import BrandLogo from '../../../../../shared/components/BrandLogo';
import { EmptyState } from '../../../../../shared/ui/Feedback';

export default function SignInUnavailablePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-app p-6">
      <BrandLogo size={56} decorative />
      <div className="w-full max-w-xl">
        <EmptyState asPageTitle title="Account recovery"
          description="Return to login to use a sample account."
          action={<Link to="/auth/login" className="btn-primary">Back to login</Link>} />
      </div>
    </main>
  );
}
