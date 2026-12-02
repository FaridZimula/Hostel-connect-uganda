'use client';

import React, { useState } from 'react';
import { formatUGX } from '@/lib/utils';
import FaIcon from './FaIcon';
import CustomSelect, { SelectOption } from './CustomSelect';

export interface FilterState {
  q: string;
  campus: string;
  area: string;
  roomType: string;
  minPrice: number;
  maxPrice: number;
  gender: string;
  amenities: string[];
  sort: string;
}

interface FilterBarProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
  totalResults: number;
  lockedCampus?: string;
  onDetectLocation?: () => void;
  locating?: boolean;
  detectedLocationLabel?: string | null;
}

export default function FilterBar({
  filters,
  onChange,
  onReset,
  totalResults,
  lockedCampus,
  onDetectLocation,
  locating = false,
  detectedLocationLabel = null,
}: FilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const toggleAmenity = (amenityId: string) => {
    const next = filters.amenities.includes(amenityId)
      ? filters.amenities.filter(a => a !== amenityId)
      : [...filters.amenities, amenityId];
    onChange({ ...filters, amenities: next });
  };

  const campusOptions: SelectOption[] = [
    { id: '', label: 'All Universities', icon: 'fa-solid fa-building-columns' },
    { id: 'Makerere University', label: 'Makerere University', icon: 'fa-solid fa-graduation-cap' },
    { id: 'MUBS', label: 'MUBS (Nakawa)', icon: 'fa-solid fa-graduation-cap' },
    { id: 'Kyambogo University', label: 'Kyambogo University', icon: 'fa-solid fa-graduation-cap' },
    { id: 'Uganda Christian University', label: 'Uganda Christian University (UCU)', icon: 'fa-solid fa-graduation-cap' },
    { id: 'KIU', label: 'KIU (Kansanga)', icon: 'fa-solid fa-graduation-cap' }
  ];

  const sortOptions: SelectOption[] = [
    { id: 'relevance', label: 'Sort: Recommended', icon: 'fa-solid fa-wand-magic-sparkles' },
    { id: 'price_asc', label: 'Price: Low to High', icon: 'fa-solid fa-arrow-down-1-9' },
    { id: 'price_desc', label: 'Price: High to Low', icon: 'fa-solid fa-arrow-down-9-1' },
    { id: 'rating', label: 'Top Rated Hostels', icon: 'fa-solid fa-star' }
  ];

  const roomTypeOptions: SelectOption[] = [
    { id: '', label: 'All Room Types', icon: 'fa-solid fa-door-open' },
    { id: 'any_single', label: 'All Single Rooms', icon: 'fa-solid fa-bed' },
    { id: 'any_double', label: 'All Double Rooms', icon: 'fa-solid fa-user-group' },
    { id: 'single_only', label: 'Single Rooms Only Hostels', icon: 'fa-solid fa-person' },
    { id: 'double_only', label: 'Double Rooms Only Hostels', icon: 'fa-solid fa-people-arrows' },
    { id: 'single', label: 'Single Room', icon: 'fa-solid fa-bed' },
    { id: 'double', label: 'Double Room', icon: 'fa-solid fa-user-group' },
    { id: 'self_contained_single', label: 'Single Self-Contained', icon: 'fa-solid fa-bath' },
    { id: 'self_contained_double', label: 'Double Self-Contained', icon: 'fa-solid fa-bath' }
  ];

  const genderOptions: SelectOption[] = [
    { id: '', label: 'All (Mixed & Single Gender)', icon: 'fa-solid fa-venus-mars' },
    { id: 'mixed', label: 'Mixed Hostel', icon: 'fa-solid fa-people-roof' },
    { id: 'girls_only', label: 'Girls Only Hostel', icon: 'fa-solid fa-person-dress' },
    { id: 'boys_only', label: 'Boys Only Hostel', icon: 'fa-solid fa-person' }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4 font-sans">
      {/* Top Search & Primary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {/* Main Search Input */}
        <div className="sm:col-span-5 relative">
          <span className="absolute left-3.5 top-3 text-slate-400">
            <FaIcon icon="fa-solid fa-magnifying-glass" className="text-xs" />
          </span>
          <input
            type="text"
            placeholder="Search hostel name, area (Kikoni, Banda...) or landmark"
            value={filters.q}
            onChange={e => onChange({ ...filters, q: e.target.value })}
            className="w-full h-[42px] pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
          />
          {filters.q && (
            <button
              onClick={() => onChange({ ...filters, q: '' })}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
            >
              <FaIcon icon="fa-solid fa-xmark" className="text-xs" />
            </button>
          )}
        </div>

        {/* Campus Dropdown (Locked to Student's University when signed in as a student) */}
        <div className="sm:col-span-3">
          {lockedCampus ? (
            <div
              title={`Showing hostels strictly for ${lockedCampus}`}
              className="w-full h-[42px] px-3.5 rounded-xl border border-[#0f3a98]/30 bg-[#e8effc]/70 text-[#0f3a98] text-xs sm:text-sm font-medium flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FaIcon icon="fa-solid fa-graduation-cap" className="text-xs text-[#0f3a98] shrink-0" />
                <span className="truncate">{lockedCampus}</span>
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#0f3a98] text-white shrink-0">
                My Campus
              </span>
            </div>
          ) : (
            <CustomSelect
              value={filters.campus}
              onChange={val => onChange({ ...filters, campus: val })}
              options={campusOptions}
              icon="fa-solid fa-graduation-cap"
              menuWidthClass="w-full min-w-[260px]"
            />
          )}
        </div>

        {/* Toggle Filters & Sort (In-Line, Same Height, Flush Full-Width) */}
        <div className="sm:col-span-4 flex items-center gap-2 w-full">
          {onDetectLocation && !lockedCampus && (
            <button
              type="button"
              onClick={onDetectLocation}
              disabled={locating}
              title="Find hostels near my current location"
              className={`h-[42px] px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap ${
                detectedLocationLabel
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-[#0f3a98]/30 bg-[#e8effc]/60 hover:bg-[#e8effc] text-[#0f3a98]'
              }`}
            >
              <FaIcon
                icon={locating ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-location-crosshairs'}
                className="text-xs"
              />
              <span className="hidden md:inline">{locating ? 'Locating...' : 'Near Me'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`h-[42px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition shrink-0 ${
              showAdvanced || filters.roomType || filters.amenities.length > 0
                ? 'border-[#0f3a98] bg-[#e8effc] text-[#0f3a98]'
                : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-slate-50'
            }`}
          >
            <FaIcon icon="fa-solid fa-sliders" className="text-xs" />
            <span>Filters</span>
            {filters.amenities.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#ffbe00] text-[#0f3a98] text-[11px] flex items-center justify-center font-medium">
                {filters.amenities.length}
              </span>
            )}
          </button>

          <CustomSelect
            value={filters.sort}
            onChange={val => onChange({ ...filters, sort: val })}
            options={sortOptions}
            className="flex-1 min-w-0"
            menuWidthClass="w-56"
            align="right"
          />
        </div>
      </div>

      {detectedLocationLabel && !lockedCampus && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          <span className="flex items-center gap-2 font-medium">
            <FaIcon icon="fa-solid fa-location-dot" className="text-emerald-600" />
            <span>{detectedLocationLabel}</span>
          </span>
          <button
            type="button"
            onClick={() => onChange({ ...filters, campus: '' })}
            className="text-[11px] font-semibold text-emerald-700 hover:underline shrink-0"
          >
            Show All
          </button>
        </div>
      )}

      {/* Quick Room Offering Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="text-[11px] font-medium text-slate-500 mr-1">Room preference:</span>
        {[
          { id: '', label: 'All Rooms' },
          { id: 'any_single', label: 'Single Rooms' },
          { id: 'any_double', label: 'Double Rooms' },
          { id: 'single_only', label: 'Single Rooms Only' },
          { id: 'double_only', label: 'Double Rooms Only' },
        ].map((chip) => {
          const isSelected = filters.roomType === chip.id;
          return (
            <button
              key={chip.id || 'all'}
              type="button"
              onClick={() => onChange({ ...filters, roomType: chip.id })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition border ${
                isSelected
                  ? 'bg-[#0f3a98] text-white border-[#0f3a98] shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0f3a98] hover:text-[#0f3a98]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Advanced Filter Drawer */}
      {showAdvanced && (
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Room Type */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Room Type</label>
              <CustomSelect
                value={filters.roomType}
                onChange={val => onChange({ ...filters, roomType: val })}
                options={roomTypeOptions}
                menuWidthClass="w-full min-w-[240px]"
              />
            </div>

            {/* Max Budget (UGX) */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <span>Budget Max:</span>
                <span className="text-[#0f3a98] font-medium">{formatUGX(filters.maxPrice)}</span>
              </div>
              <input
                type="range"
                min={500000}
                max={3000000}
                step={50000}
                value={filters.maxPrice}
                onChange={e => onChange({ ...filters, maxPrice: parseInt(e.target.value) })}
                className="w-full accent-[#0f3a98] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1 font-medium">
                <span>UGX 500k</span>
                <span>UGX 3M+</span>
              </div>
            </div>

            {/* Gender Policy */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Gender Policy</label>
              <CustomSelect
                value={filters.gender}
                onChange={val => onChange({ ...filters, gender: val })}
                options={genderOptions}
                menuWidthClass="w-full min-w-[240px]"
              />
            </div>
          </div>

          {/* Amenities Checklist with FontAwesome Icons */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Must-Have Amenities</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'water', label: 'Constant Water', icon: 'fa-solid fa-droplet' },
                { id: 'power_backup', label: 'Standby Generator', icon: 'fa-solid fa-bolt' },
                { id: 'wifi', label: 'Fast WiFi', icon: 'fa-solid fa-wifi' },
                { id: 'shuttle', label: 'Campus Shuttle', icon: 'fa-solid fa-van-shuttle' },
                { id: 'meals', label: 'Meals / Dining', icon: 'fa-solid fa-utensils' },
                { id: 'security', label: 'CCTV & Guards', icon: 'fa-solid fa-shield-halved' },
                { id: 'gym', label: 'Gym Facility', icon: 'fa-solid fa-dumbbell' }
              ].map(amenity => {
                const active = filters.amenities.includes(amenity.id);
                return (
                  <button
                    key={amenity.id}
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 border transition ${
                      active
                        ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <FaIcon
                      icon={active ? 'fa-solid fa-check' : amenity.icon}
                      className={`text-xs ${active ? 'text-white' : 'text-slate-500'}`}
                    />
                    <span>{amenity.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-slate-600">
              Showing <strong className="text-[#0f3a98]">{totalResults}</strong> matching hostels
            </span>
            <button
              onClick={onReset}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              Reset all filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
