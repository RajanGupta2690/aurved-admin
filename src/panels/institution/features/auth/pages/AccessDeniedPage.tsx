/**
 * Access Denied Page
 * Enhanced error page for unauthorized screen access
 */

import { useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Home } from 'lucide-react';

export default function AccessDeniedPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 bg-danger-100 rounded-full mb-6">
            <Lock className="w-10 h-10 text-danger-600" />
          </div>

          {/* Title and message */}
          <h1 className="text-4xl font-bold text-charcoal-900 mb-2">Access Denied</h1>
          <p className="text-charcoal-600 mb-6">
            You don't have permission to access this screen. If you believe this is a mistake, please contact your administrator.
          </p>

          {/* Reasons */}
          <div className="bg-danger-50 border border-danger-200 rounded-lg p-4 mb-8 text-left">
            <p className="text-sm font-medium text-danger-900 mb-2">Common reasons:</p>
            <ul className="text-sm text-danger-800 space-y-1">
              <li>• Your account role doesn't have access to this feature</li>
              <li>• Your institution hasn't enabled this feature</li>
              <li>• Your subscription plan doesn't include this feature</li>
              <li>• Your session has expired</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={() => navigate(-1)}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 transition-all min-h-[44px]"
            >
              <ArrowLeft size={18} />
              Go Back
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 border-2 border-charcoal-200 text-charcoal-700 rounded-lg font-medium hover:bg-charcoal-50 transition-all min-h-[44px]"
            >
              <Home size={18} />
              Back to Home
            </button>
          </div>

          {/* Support link */}
          <div className="mt-8 pt-6 border-t border-charcoal-200">
            <p className="text-charcoal-600 text-sm mb-2">Need help?</p>
            <a
              href="#"
              className="text-primary-600 hover:text-primary-700 font-medium text-sm transition-colors"
            >
              Contact support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
