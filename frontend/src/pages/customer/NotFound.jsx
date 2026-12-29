import { Link } from 'react-router-dom';
import useTitle from '../../hooks/useTitle';
export default function NotFound() {
  useTitle('Page not found');
  return <div className="container-x py-24 text-center"><p className="text-6xl font-extrabold text-brand">404</p><h1 className="mt-3 text-2xl font-extrabold">Page not found</h1><p className="mt-2 text-gray-500">The page you are looking for does not exist or has moved.</p><Link to="/" className="btn-primary mt-6">Back to home</Link></div>;
}
