'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { ApiClientError, searchLocations } from '@/lib/api-client';
import type { GeoLocationResult } from '@/types/breathewise';

interface LocationSearchBoxProps {
  inputId: string;
  label: string;
  srOnlyLabel?: boolean;
  placeholder?: string;
  buttonText?: string;
  actionText?: string;
  onSelect: (location: GeoLocationResult) => void;
}

export function LocationSearchBox({
  inputId,
  label,
  srOnlyLabel = false,
  placeholder = 'Enter any city (e.g., Delhi, Mumbai, Bengaluru, London)...',
  buttonText = 'Search',
  actionText = 'Select',
  onSelect,
}: LocationSearchBoxProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeoLocationResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchedEmpty, setSearchedEmpty] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function handleSearch() {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setError('Enter at least 2 characters to search.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearching(true);
    setError(null);
    setSearchedEmpty(false);

    try {
      const list = await searchLocations(trimmed, controller.signal);
      setResults(list);
      setSearchedEmpty(list.length === 0);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not reach location search service.'
      );
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        className={srOnlyLabel ? 'sr-only' : 'block text-sm font-semibold text-slate-800 mb-1.5'}
      >
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-sm text-slate-900"
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {searching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            buttonText
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {searchedEmpty && !error && (
        <p role="status" className="mt-2 text-xs text-slate-600">
          No matching cities found. Try a larger nearby city.
        </p>
      )}

      {results.length > 0 && (
        <ul
          aria-label="Location search results"
          className="mt-2 divide-y divide-slate-100 rounded-xl border border-emerald-200 bg-emerald-50/40"
        >
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  onSelect(r);
                  setResults([]);
                  setQuery('');
                  setSearchedEmpty(false);
                }}
                className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm text-slate-900 hover:bg-emerald-100/60"
              >
                <span>
                  {r.name}
                  {r.admin1 ? `, ${r.admin1}` : ''} — {r.country}
                </span>
                <span className="text-xs font-semibold text-teal-800">{actionText}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
