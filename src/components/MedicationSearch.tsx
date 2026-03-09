import { useState, useEffect, useRef, useCallback } from 'react';
import { medicationsApi } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import type { MedicationResult } from '../types';

export interface MedicationSelectData {
  medication_name: string;
  din: string;
  strength: string;
  dosage_form: string;
}

interface MedicationSearchProps {
  onSelect: (data: MedicationSelectData) => void;
  placeholder?: string;
  className?: string;
}

export default function MedicationSearch({ onSelect, placeholder = 'Search medication by name or DIN...', className = '' }: MedicationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MedicationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const debouncedQuery = useDebounce(query, 450);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const isDin = /^\d{8}$/.test(debouncedQuery.trim());
    medicationsApi
      .search({
        [isDin ? 'din' : 'q']: debouncedQuery.trim(),
        limit: 15,
        status: '2',
      })
      .then((data) => {
        setResults(data);
        setHighlighted(0);
      })
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  useEffect(() => {
    setOpen(query.length > 0 && (loading || results.length > 0));
  }, [query, loading, results]);

  const handleSelect = useCallback(
    (med: MedicationResult) => {
      onSelect({
        medication_name: med.brand_name || '',
        din: med.din || '',
        strength: med.strength || '',
        dosage_form: med.dosage_form || '',
      });
      setQuery('');
      setResults([]);
      setOpen(false);
      inputRef.current?.focus();
    },
    [onSelect]
  );

  useEffect(() => {
    const el = listRef.current;
    if (el && highlighted >= 0 && highlighted < results.length) {
      const item = el.children[highlighted] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlighted, results.length]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) {
      if (e.key === 'Escape') setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => (h < results.length - 1 ? h + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => (h > 0 ? h - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(results[highlighted]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setHighlighted(0);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-3 py-2 pl-9 border rounded-md border-slate-300 focus:ring-2 focus:ring-healthcare-teal focus:border-healthcare-teal"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls="medication-list"
        />
        <svg
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {open && (
        <ul
          ref={listRef}
          id="medication-list"
          role="listbox"
          className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-64 overflow-auto"
        >
          {loading && (
            <li className="px-4 py-3 text-slate-500 text-sm">Searching Health Canada database...</li>
          )}
          {!loading && results.length === 0 && debouncedQuery && (
            <li className="px-4 py-3 text-slate-500 text-sm">No medications found.</li>
          )}
          {!loading &&
            results.map((med, i) => (
              <li
                key={`${med.din}-${med.drug_code || i}`}
                role="option"
                aria-selected={i === highlighted}
                onClick={() => handleSelect(med)}
                onMouseEnter={() => setHighlighted(i)}
                className={`px-4 py-3 cursor-pointer text-sm ${
                  i === highlighted ? 'bg-healthcare-teal/10 text-healthcare-teal' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="font-medium">
                  {med.brand_name} {med.din && `(DIN: ${med.din})`}
                </div>
                {(med.descriptor || med.strength || med.dosage_form) && (
                  <div className="text-slate-500 text-xs mt-0.5">
                    {[med.strength, med.dosage_form, med.descriptor].filter(Boolean).join(' · ')}
                  </div>
                )}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
