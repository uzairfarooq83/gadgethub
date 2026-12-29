import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import ProductGrid from './ProductGrid';
import { ErrorState } from '../common/Feedback';

export default function ProductSection({ title, subtitle, params, viewAll, limit = 4 }) {
  const { data, loading, error, reload } = useFetch('/products', { limit, ...params });
  if (!loading && !error && !data?.items?.length) return null;
  return (
    <section className="container-x py-10">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div><h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>{subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}</div>
        {viewAll && <Link to={viewAll} className="flex items-center gap-1 whitespace-nowrap text-sm font-bold text-brand hover:underline">View all <ArrowRight size={16} /></Link>}
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : <ProductGrid products={data?.items || []} loading={loading} skeletons={limit} cols="grid-cols-2 lg:grid-cols-4" />}
    </section>
  );
}
