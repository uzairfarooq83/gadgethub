import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { visualFor } from '../../components/common/ProductImage';
import { ErrorState } from '../../components/common/Feedback';

export default function Categories() {
  useTitle('Categories');
  const { data, loading, error, reload } = useFetch('/categories');
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold">All categories</h1>
      <p className="mt-1 text-gray-500">Browse GadgetHub by what you need.</p>
      {error ? <div className="mt-6"><ErrorState message={error} onRetry={reload} /></div> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-48" />) : data.categories.map((c) => {
            const [, Icon, [c1, c2]] = visualFor(c.name);
            return (
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
                {c.image?.url ? <img src={c.image.url} alt={c.name} className="h-32 w-full object-cover" /> :
                  <div className="flex h-32 items-center justify-center" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}><Icon size={52} strokeWidth={1.4} className="text-navy/70" /></div>}
                <div className="p-5"><h2 className="font-bold group-hover:text-brand">{c.name}</h2><p className="mt-1 line-clamp-2 text-sm text-gray-500">{c.description}</p><p className="mt-3 text-xs font-semibold text-brand">{c.productCount} products</p></div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
