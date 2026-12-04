import { Navigate, useLocation } from 'react-router-dom';
import { usePortal } from '../../../../../core/context/portalContext';

/** The old Settings address. What was there is now under Institution profile, Campuses, Curriculum and Staff policies. */
export default function SettingsRedirect() {
  const { path } = usePortal();
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: path('institution'), search, hash }} replace />;
}
