import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Hostel, HostelPhoto, RoomType } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats integer amount to Ugandan Shilling (UGX) standard currency string
 * e.g., 850000 -> "UGX 850,000"
 */
export function formatUGX(amount: number): string {
  if (isNaN(amount)) return 'UGX 0';
  return `UGX ${Math.round(amount).toLocaleString('en-US')}`;
}

/**
 * Format date in Africa/Kampala local format
 */
export function formatDateEAT(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('en-UG', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Kampala',
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Generate standard WhatsApp click-to-chat deep link
 */
export function getWhatsAppDeepLink(phone: string, text: string): string {
  // Normalize phone number (strip +, spaces, dashes)
  let cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '256' + cleanPhone.slice(1);
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Generate tel: phone dialer link
 */
export function getPhoneDialerLink(phone: string): string {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

export type RoomOfferingKind = 'single_only' | 'double_only' | 'both' | 'other' | 'none';

/** Returns true if a room type is any Single variant (standard or self-contained). */
export function isSingleRoomType(type?: string): boolean {
  return type === 'single' || type === 'self_contained_single';
}

/** Returns true if a room type is any Double variant (standard or self-contained). */
export function isDoubleRoomType(type?: string): boolean {
  return type === 'double' || type === 'self_contained_double';
}

/**
 * Summarizes whether a hostel offers Single rooms alone, Double rooms alone, or both.
 */
export function getRoomOfferingSummary(rooms: Array<{ type?: string }> = []): {
  kind: RoomOfferingKind;
  label: string;
  shortLabel: string;
  hasSingle: boolean;
  hasDouble: boolean;
} {
  if (!rooms || rooms.length === 0) {
    return { kind: 'none', label: 'No rooms listed', shortLabel: 'No rooms', hasSingle: false, hasDouble: false };
  }
  const hasSingle = rooms.some((r) => isSingleRoomType(r.type));
  const hasDouble = rooms.some((r) => isDoubleRoomType(r.type));

  if (hasSingle && !hasDouble) {
    return { kind: 'single_only', label: 'Single Rooms Only', shortLabel: 'Single Only', hasSingle: true, hasDouble: false };
  }
  if (hasDouble && !hasSingle) {
    return { kind: 'double_only', label: 'Double Rooms Only', shortLabel: 'Double Only', hasSingle: false, hasDouble: true };
  }
  if (hasSingle && hasDouble) {
    return { kind: 'both', label: 'Single & Double', shortLabel: 'Single & Double', hasSingle: true, hasDouble: true };
  }
  return { kind: 'other', label: 'Shared / Group Rooms', shortLabel: 'Shared Rooms', hasSingle: false, hasDouble: false };
}

/**
 * Evaluates whether a hostel's rooms match a roomType filter (supporting both broad and single/double-only filters).
 */
export function matchesRoomTypeFilter(rooms: Array<{ type?: string }> = [], roomType?: string | null): boolean {
  if (!roomType) return true;
  if (roomType === 'any_single') return rooms.some((r) => isSingleRoomType(r.type));
  if (roomType === 'any_double') return rooms.some((r) => isDoubleRoomType(r.type));
  if (roomType === 'single_only') return getRoomOfferingSummary(rooms).kind === 'single_only';
  if (roomType === 'double_only') return getRoomOfferingSummary(rooms).kind === 'double_only';
  if (roomType === 'both') return getRoomOfferingSummary(rooms).kind === 'both';
  return rooms.some((r) => r.type === roomType);
}

/** Evaluates whether a single room entry matches an active roomType filter. */
export function matchesIndividualRoomType(room: { type?: string }, roomType?: string | null): boolean {
  if (!roomType) return true;
  if (roomType === 'any_single' || roomType === 'single_only') return isSingleRoomType(room.type);
  if (roomType === 'any_double' || roomType === 'double_only') return isDoubleRoomType(room.type);
  if (roomType === 'both') return isSingleRoomType(room.type) || isDoubleRoomType(room.type);
  return room.type === roomType;
}

/**
 * Formats a clean, readable property listing title with room type, gender policy, and area location
 * e.g., "Single Self Contained Room in Banda", "Double Room for Girls in Banda", "Single Room in Kikoni"
 */
export function formatPropertyCardTitle(hostel: Hostel, room?: RoomType): string {
  const area = hostel.area || hostel.campus || 'Kampala';
  const isGirls = hostel.genderPolicy === 'girls_only';
  const isBoys = hostel.genderPolicy === 'boys_only';

  if (!room) {
    if (isGirls) return `Hostel for Girls in ${area}`;
    if (isBoys) return `Hostel for Boys in ${area}`;
    return `Student Hostel in ${area}`;
  }

  // Normalize room name e.g. "Single Self-Contained" -> "Single Self Contained"
  let baseName = room.name
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Ensure "Room" is in the room descriptor
  let roomPart = baseName;
  if (!/\broom\b/i.test(roomPart)) {
    // If it has "with Balcony" or similar, insert Room before "with"
    if (/\bwith\b/i.test(roomPart)) {
      roomPart = roomPart.replace(/\bwith\b/i, 'Room with');
    } else {
      roomPart = `${roomPart} Room`;
    }
  }

  // Insert gender qualifier if not already present
  if (isGirls && !/girl/i.test(roomPart)) {
    if (/\bwith\b/i.test(roomPart)) {
      roomPart = roomPart.replace(/\bwith\b/i, 'for Girls with');
    } else {
      roomPart = `${roomPart} for Girls`;
    }
  } else if (isBoys && !/boy/i.test(roomPart)) {
    if (/\bwith\b/i.test(roomPart)) {
      roomPart = roomPart.replace(/\bwith\b/i, 'for Boys with');
    } else {
      roomPart = `${roomPart} for Boys`;
    }
  }

  return `${roomPart} in ${area}`;
}

export interface RoomCardEntry {
  cardKey: string;
  hostel: Hostel;
  room?: RoomType;
  roomIndex: number;
}

/**
 * Picks a distinct photo for a single or double room card when multiple images exist,
 * matching caption keywords first, then alternating by room index, falling back to cover.
 */
export function pickRoomCardPhoto(
  photos: HostelPhoto[] = [],
  room?: Pick<RoomType, 'type' | 'name'>,
  roomIndex = 0
): HostelPhoto | undefined {
  if (!photos || photos.length === 0) return undefined;
  const imagePhotos = photos.filter((p) => p.mediaType !== 'video');
  const pool = imagePhotos.length > 0 ? imagePhotos : photos;

  if (room) {
    const keyword = isDoubleRoomType(room.type)
      ? 'double'
      : isSingleRoomType(room.type)
        ? 'single'
        : '';
    if (keyword) {
      const captionMatch = pool.find((p) => (p.caption || '').toLowerCase().includes(keyword));
      if (captionMatch) return captionMatch;
    }
    if (roomIndex > 0 && pool.length > 1) {
      return pool[roomIndex % pool.length];
    }
  }

  return pool.find((p) => p.isCover) || pool[0];
}

/**
 * Expands each hostel into one card entry per matching room so Single rooms and Double rooms
 * render on separate cards even when they belong to the same hostel.
 */
export function expandHostelsToRoomCards(
  hostels: Hostel[],
  filters?: { roomType?: string | null; maxPrice?: number; minPrice?: number }
): RoomCardEntry[] {
  const entries: RoomCardEntry[] = [];
  const roomType = filters?.roomType || '';
  const maxPrice = filters?.maxPrice ?? Infinity;
  const minPrice = filters?.minPrice ?? 0;

  for (const hostel of hostels) {
    const rooms = hostel.rooms || [];
    if (rooms.length === 0) {
      if (!roomType) {
        entries.push({ cardKey: hostel.id, hostel, room: undefined, roomIndex: 0 });
      }
      continue;
    }

    if (roomType && !matchesRoomTypeFilter(rooms, roomType)) {
      continue;
    }

    rooms.forEach((room, roomIndex) => {
      if (!matchesIndividualRoomType(room, roomType)) return;
      if (room.rentUgx < minPrice || room.rentUgx > maxPrice) return;
      entries.push({
        cardKey: `${hostel.id}::${room.id}`,
        hostel,
        room,
        roomIndex,
      });
    });
  }

  return entries;
}
