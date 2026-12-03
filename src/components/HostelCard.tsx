'use client';

import React from 'react';
import Link from 'next/link';
import { Hostel, RoomType } from '@/types';
import { formatPropertyCardTitle, formatUGX, pickRoomCardPhoto } from '@/lib/utils';
import FaIcon from './FaIcon';

interface HostelCardProps {
  hostel: Hostel;
  room?: RoomType;
  roomIndex?: number;
  fullWidth?: boolean;
  isShortlisted?: boolean;
  onToggleShortlist?: (hostel: Hostel, room?: RoomType) => void;
  isComparing?: boolean;
  onToggleCompare?: (hostel: Hostel) => void;
  onContactClick?: (hostel: Hostel) => void;
}

export default function HostelCard({
  hostel,
  room,
  roomIndex = 0,
  fullWidth = false,
  isShortlisted = false,
  onToggleShortlist,
}: HostelCardProps) {
  const rents = hostel.rooms.map(r => r.rentUgx);
  const rent = room ? room.rentUgx : (rents.length ? Math.min(...rents) : 0);
  const detailHref = room ? `/hostels/${hostel.id}?room=${encodeURIComponent(room.id)}` : `/hostels/${hostel.id}`;
  const coverPhoto = pickRoomCardPhoto(hostel.photos, room, roomIndex);
  const cardTitle = formatPropertyCardTitle(hostel, room);

  return (
    <Link
      href={detailHref}
      className={`group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md hover:border-[#0f3a98] transition-all flex flex-col font-sans snap-start select-none ${
        fullWidth ? 'w-full h-[235px] sm:h-[290px]' : 'w-[250px] sm:w-[270px] h-[290px] shrink-0'
      }`}
    >
      {/* Image Container */}
      <div className={`relative w-full bg-slate-100 overflow-hidden shrink-0 ${
        fullWidth ? 'h-[135px] sm:h-[180px]' : 'h-[180px]'
      }`}>
        {coverPhoto ? (
          <img
            src={coverPhoto.url}
            alt={cardTitle}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
            No Photo Available
          </div>
        )}

        {/* Shortlist Heart Action on Top-Right */}
        {onToggleShortlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleShortlist(hostel, room);
            }}
            title={isShortlisted ? 'Remove from saved' : 'Save room'}
            className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition shadow-sm ${
              isShortlisted
                ? 'bg-rose-600 text-white'
                : 'bg-white/90 hover:bg-white text-slate-600 hover:text-rose-600'
            }`}
          >
            <FaIcon
              icon={isShortlisted ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}
              className="text-xs"
            />
          </button>
        )}
      </div>

      {/* Card Body - Prominent Typography with High Readability */}
      <div className={`flex-1 flex flex-col justify-between min-h-0 ${
        fullWidth ? 'px-2.5 py-2 sm:px-3.5 sm:py-3' : 'px-3.5 py-3'
      }`}>
        {/* Title of property with its location */}
        <h3 className={`font-semibold text-slate-800 group-hover:text-[#0f3a98] transition line-clamp-2 leading-snug ${
          fullWidth ? 'text-[13px] sm:text-[15px]' : 'text-[15px] sm:text-[16px]'
        }`}>
          {cardTitle}
        </h3>

        {/* Price and / Per Semester on the EXACT same line - Clean & Balanced */}
        <div className="flex items-baseline gap-1 pt-1 text-slate-900 flex-nowrap min-w-0">
          <span className={`font-bold text-[#0f3a98] whitespace-nowrap ${
            fullWidth ? 'text-[12.5px] sm:text-[16px]' : 'text-[16px] sm:text-[17px]'
          }`}>
            {formatUGX(rent)}
          </span>
          <span className={`text-slate-500 font-normal whitespace-nowrap truncate ${
            fullWidth ? 'text-[9.5px] sm:text-[12px]' : 'text-[12px] sm:text-[13px]'
          }`}>
            / Per Semester
          </span>
        </div>
      </div>
    </Link>
  );
}
