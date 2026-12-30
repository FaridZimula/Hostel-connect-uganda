'use client';

import React, { useState, useRef, useEffect } from 'react';
import FaIcon from './FaIcon';

export interface SelectOption {
  id: string;
  label: string;
  icon?: string;
  badge?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  icon?: string;
  className?: string;
  menuWidthClass?: string;
  align?: 'left' | 'right';
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  searchable,
  searchPlaceholder = 'Type to search...',
  icon,
  className = '',
  menuWidthClass = 'w-full min-w-[200px]',
  align = 'left'
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSearchable = searchable ?? options.length > 8;
  const selectedOption = options.find(o => o.id === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isOpen && isSearchable) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [isOpen, isSearchable]);

  const filteredOptions = query.trim()
    ? options.filter(option => {
        const q = query.trim().toLowerCase();
        return option.label.toLowerCase().includes(q) || option.id.toLowerCase().includes(q);
      })
    : options;

  return (
    <div ref={containerRef} className={`relative font-sans ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(prev => {
            if (prev) setQuery('');
            return !prev;
          });
        }}
        className={`w-full h-[42px] px-3.5 rounded-xl border transition-all text-xs sm:text-sm font-medium flex items-center justify-between gap-2 bg-slate-50 hover:bg-white text-slate-800 focus:outline-none shadow-2xs ${
          isOpen
            ? 'border-[#0f3a98] ring-2 ring-[#0f3a98]/20 bg-white'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {icon ? (
            <FaIcon icon={icon} className="text-xs text-[#0f3a98] shrink-0" />
          ) : selectedOption?.icon ? (
            <FaIcon icon={selectedOption.icon} className="text-xs text-[#0f3a98] shrink-0" />
          ) : null}
          <span className="truncate text-slate-700">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <FaIcon
          icon="fa-solid fa-chevron-down"
          className={`text-[10px] text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-[#0f3a98]' : ''
          }`}
        />
      </button>

      {/* Floating Menu */}
      {isOpen && (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full mt-1.5 ${menuWidthClass} max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200/90 z-50 animate-in fade-in zoom-in-95 duration-150 overflow-hidden`}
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

          <div className="py-1.5 max-h-60 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-xs text-slate-400">
                No matching option found
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.id === value;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? 'bg-[#e8effc] text-[#0f3a98]'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 truncate">
                      {option.icon && (
                        <FaIcon
                          icon={option.icon}
                          className={`text-xs shrink-0 ${
                            isSelected ? 'text-[#0f3a98]' : 'text-slate-400'
                          }`}
                        />
                      )}
                      <span className="truncate">{option.label}</span>
                    </div>

                    {isSelected && (
                      <FaIcon icon="fa-solid fa-check" className="text-xs text-[#0f3a98] shrink-0" />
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

