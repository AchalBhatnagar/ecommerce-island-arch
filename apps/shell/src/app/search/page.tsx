import { Suspense } from 'react';
import { SearchInterface } from '@/components/SearchInterface';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function SearchPage() {
  return (
    <main className="page-search">
      <header className="site-header">
        <a href="/" className="site-title">YCompany</a>
      </header>
      <h1 className="search-heading">Search Products</h1>
      <ErrorBoundary>
        <Suspense fallback={
          <div className="loading-container" aria-live="polite">
            <LoadingSpinner size="large" />
            <p>Loading search…</p>
          </div>
        }>
          <SearchInterface />
        </Suspense>
      </ErrorBoundary>
    </main>
  );
}
