import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import ProductGrid from '../../components/products/ProductGrid';
import Pagination from '../../components/common/Pagination';
import { EmptyState, ErrorState } from '../../components/common/Feedback';

const SORTS = [['newest', 'Newest arrivals'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['discount', 'Highest discount'], ['popular', 'Popular products']];

export default function Shop() {
  useTitle('Shop');
  const [sp, setSp] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const get = (k) => sp.get(k) || '';
  const set = (patch) => { const n = new URLSearchParams(sp); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); if (!('page' in patch)) n.delete('page'); setSp(n); };

  const params = { search: get('q'), category: get('category'), brand: get('brand'), minPrice: get('minPrice'), maxPrice: get('maxPrice'), minDiscount: get('minDiscount'), availability: get('availability'), featured: get('featured'), sort: get('sort') || 'newest', page: get('page') || 1, limit: 12 };
  const { data, loading, error, reload } = useFetch('/products', params);
  const { data: cats } = useFetch('/categories');
  const { data: brandData } = useFetch('/products/brands');

  const [price, setPrice] = useState({ min: get('minPrice'), max: get('maxPrice') });
  const selectedBrands = get('brand') ? get('brand').split(',') : [];
  const toggleBrand = (b) => set({ brand: (selectedBrands.includes(b) ? selectedBrands.filter((x) => x !== b) : [...selectedBrands, b]).join(',') });
  const activeCount = ['category', 'brand', 'minPrice', 'maxPrice', 'minDiscount', 'availability', 'q', 'featured'].filter(get).length;

  const label = 'mb-2 block text-sm font-bold';
  const filters = (
    <div className="space-y-6">
      <div>
        <label className={label} htmlFor="cat">Category</label>
        <select id="cat" className="input" value={get('category')} onChange={(e) => set({ category: e.target.value })}>
          <option value="">All categories</option>{cats?.categories.map((c) => <option key={c._id} value={c.slug}>{c.name} ({c.productCount})</option>)}
        </select>
      </div>
      <div>
        <span className={label}>Brand</span>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {brandData?.brands.map((b) => <label key={b} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-brand" checked={selectedBrands.includes(b)} onChange={() => toggleBrand(b)} />{b}</label>)}
        </div>
      </div>
      <div>
        <span className={label}>Price (Rs.)</span>
        <div className="flex items-center gap-2">
          <input className="input" type="number" min="0" placeholder="Min" aria-label="Minimum price" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
          <span className="text-gray-400">–</span>
          <input className="input" type="number" min="0" placeholder="Max" aria-label="Maximum price" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
        </div>
        <button className="btn-dark mt-2 w-full !py-2" onClick={() => set({ minPrice: price.min, maxPrice: price.max })}>Apply price</button>
      </div>
      <div>
        <label className={label} htmlFor="disc">Discount</label>
        <select id="disc" className="input" value={get('minDiscount')} onChange={(e) => set({ minDiscount: e.target.value })}>
          <option value="">Any</option><option value="1">Any discount</option><option value="10">10% or more</option><option value="20">20% or more</option>
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-brand" checked={get('availability') === 'in-stock'} onChange={(e) => set({ availability: e.target.checked ? 'in-stock' : '' })} />In stock only</label>
      {activeCount > 0 && <button className="btn-outline w-full" onClick={() => { setSp({}); setPrice({ min: '', max: '' }); }}>Clear all filters</button>}
    </div>
  );

  return (
    <div className="container-x py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{get('q') ? `Results for “${get('q')}”` : 'Shop all products'}</h1>
          <p className="mt-1 text-sm text-gray-500">{loading ? 'Loading…' : `${data?.total ?? 0} products`}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters(true)} className="btn-outline lg:hidden"><SlidersHorizontal size={16} /> Filters{activeCount > 0 && ` (${activeCount})`}</button>
          <select aria-label="Sort products" className="input !w-auto" value={params.sort} onChange={(e) => set({ sort: e.target.value })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block"><div className="card sticky top-28 p-5">{filters}</div></aside>
        {showFilters && (
          <div className="fixed inset-0 z-50 bg-navy/60 lg:hidden" onClick={() => setShowFilters(false)}>
            <div className="absolute inset-y-0 right-0 w-80 max-w-full overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Filters</h2><button onClick={() => setShowFilters(false)} aria-label="Close filters"><X /></button></div>{filters}
            </div>
          </div>
        )}
        <div>
          {error ? <ErrorState message={error} onRetry={reload} />
            : !loading && !data?.items.length ? <EmptyState icon={SearchX} title="No products found" text="Try a different search or remove some filters." action={<button className="btn-primary" onClick={() => setSp({})}>Reset filters</button>} />
            : <><ProductGrid products={data?.items || []} loading={loading} skeletons={8} cols="grid-cols-2 xl:grid-cols-3" /><Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={(p) => { set({ page: String(p) }); window.scrollTo(0, 0); }} /></>}
        </div>
      </div>
    </div>
  );
}
