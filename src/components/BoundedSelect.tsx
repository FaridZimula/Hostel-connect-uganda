'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import FaIcon from './FaIcon';

export interface BoundedSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  listMaxHeight: number;
}

/**
 * Bounded custom dropdown menu styled in Hostel Connect theme blue (#0f3a98).
 * Renders via a fixed-position portal so it is never clipped by modal
 * overflow-hidden containers and scrolls smoothly on desktop & mobile.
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
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSearchable = searchable ?? options.length > 8;

  const updateCoords = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const searchBarH = isSearchable ? 48 : 0;

    // Open upward if tight below and more room above
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const available = openUpward ? spaceAbove : spaceBelow;
    const listMaxHeight = Math.max(120, Math.min(240, available - searchBarH - 8));

    setCoords({
      ...(openUpward
        ? { bottom: viewportH - rect.top + 4 }
        : { top: rect.bottom + 4 }),
      left: rect.left,
      width: rect.width,
      listMaxHeight,
    });
  }, [isSearchable]);

  useEffect(() => {
    if (!open) return;

    updateCoords();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setQuery('');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };

    const handleReposition = (e: Event) => {
      // Ignore scroll events originating inside the dropdown list itself
      if (e.target && menuRef.current?.contains(e.target as Node)) return;
      updateCoords();
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    if (isSearchable) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, isSearchable, updateCoords]);

  const currentLabel = options.find(o => o.value === value)?.label || placeholder;

  const filteredOptions = query.trim()
    ? options.filter(opt => {
        if (!opt.value) return false;
        const q = query.trim().toLowerCase();
        return opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q);
      })
    : options;

  const menuPortal =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
            }}
            className={`rounded-xl border border-slate-200 bg-white shadow-2xl z-[9999] overflow-hidden font-sans ${menuClassName}`}
          >
            {isSearchable && (
              <div className="p-2 border-b border-slate-100 bg-slate-50/90">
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

            <div
              style={{ maxHeight: coords.listMaxHeight }}
              className="overflow-y-auto overscroll-contain py-1"
            >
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
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <button
        ref={buttonRef}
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

      {menuPortal}
    </div>
  );
}
