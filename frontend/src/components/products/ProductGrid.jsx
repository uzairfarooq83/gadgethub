import ProductCard from './ProductCard';

export const ProductSkeleton = () => (
  <div className="card overflow-hidden">
    <div className="skeleton aspect-square w-full !rounded-none" />
    <div className="space-y-2.5 p-4"><div className="skeleton h-3 w-1/3" /><div className="skeleton h-4 w-full" /><div className="skeleton h-4 w-2/3" /><div className="skeleton h-6 w-1/2" /><div className="skeleton h-9 w-full" /></div>
  </div>
);

export default function ProductGrid({ products, loading, skeletons = 8, cols = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4' }) {
  return (
    <div className={`grid gap-4 sm:gap-5 ${cols}`}>
      {loading ? Array.from({ length: skeletons }, (_, i) => <ProductSkeleton key={i} />) : products.map((p) => <ProductCard key={p._id} product={p} />)}
    </div>
  );
}
