import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';

export default function ProtectedRoute({ children }) {
  const { authenticated, loading } = useAuth();
  if (loading) return <main className="screen-center"><Logo /><p className="muted-text">Loading ArsMessage...</p></main>;
  if (!authenticated) return <Navigate to="/login" replace />;
  return children;
}
