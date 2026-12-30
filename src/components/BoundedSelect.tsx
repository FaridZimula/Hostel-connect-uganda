'use client';

import React, { useState, useEffect, useRef } from 'react';
import FaIcon from './FaIcon';

export interface BoundedSelectOption<T extends string = string> {
  value: T;
  label: string;
}

/**
 * Bounded custom dropdown menu styled in Hostel Connect theme blue (#0f3a98)
 * that stays strictly within its container width on mobile frames without
 * native OS <select> popup overflow.
 */
export default function BoundedSelect<T extends string = string>({
  value,
  options,
  onChange,
  placeholder = 'Select option...',
  searchable,
  searchPlaceholder = 'Type to search...',
  className = '',
  buttonClassName = '',
  menuClassName = '',
}: {
  value: T;
  options: BoundedSelectOption<T>[];
  onChange: (next: T) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSearchable = searchable ?? options.length > 8;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      if (isSearchable) {
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, isSearchable]);

  const currentLabel = options.find(o => o.value === value)?.label || placeholder;

  const filteredOptions = query.trim()
    ? options.filter(opt => {
        if (!opt.value) return false;
        const q = query.trim().toLowerCase();
        return opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q);
      })
    : options;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen(prev => {
            if (prev) setQuery('');
            return !prev;
          });
        }}
        aria-expanded={open}
        className={`w-full px-3 py-2 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-2 text-left transition hover:border-[#0f3a98] focus:outline-none focus:ring-2 focus:ring-[#0f3a98] ${buttonClassName}`}
      >
        <span className="truncate font-medium text-[#0f3a98]">{currentLabel}</span>
        <FaIcon
          icon="fa-solid fa-chevron-down"
          className={`text-[10px] text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#0f3a98]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden ${menuClassName}`}
        >
          {isSearchable && (
            <div className="p-2 border-b border-slate-100 bg-slate-50/80">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <FaIcon icon="fa-solid fa-magnifying-glass" className="text-[11px]" />
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] focus:border-[#0f3a98]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <FaIcon icon="fa-solid fa-xmark" className="text-[11px]" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No matching option found
              </div>
            ) : (
              filteredOptions.map(opt => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-2 text-left text-xs transition flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#0f3a98] text-white font-semibold'
                        : 'text-slate-700 hover:bg-[#edf2fc] hover:text-[#0f3a98] font-medium'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && (
                      <FaIcon icon="fa-solid fa-check" className="text-[10px] text-[#ffbe00] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
