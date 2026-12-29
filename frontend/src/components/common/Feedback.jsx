import { Loader2, PackageOpen, AlertTriangle } from 'lucide-react';

export const Spinner = ({ className = '' }) => <Loader2 className={`animate-spin text-brand ${className}`} />;
export const PageLoader = () => <div className="flex min-h-[40vh] items-center justify-center"><Spinner size={32} className="h-8 w-8" /></div>;

export function EmptyState({ icon: Icon = PackageOpen, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl2 border border-dashed border-gray-300 bg-surface px-6 py-14 text-center">
      <Icon className="mb-3 h-12 w-12 text-gray-400" strokeWidth={1.4} />
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-md text-sm text-gray-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-xl2 border border-red-200 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle className="mb-2 h-10 w-10 text-red-500" />
      <p className="font-semibold text-red-700">{message || 'Could not load this content.'}</p>
      <p className="mt-1 text-sm text-red-600/80">Check your connection and try again.</p>
      {onRetry && <button onClick={onRetry} className="btn-primary mt-4">Try again</button>}
    </div>
  );
}
