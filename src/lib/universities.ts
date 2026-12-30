export interface UniversityEntry {
  /** Stored/filter canonical value (preserves compatibility with existing DB records) */
  value: string;
  /** Exact display label shown across the website */
  label: string;
}

/**
 * Official ordered list of Ugandan universities displayed across
 * FilterBar, Registration (Student / Custodian / Broker), Seller Portal,
 * Admin Dashboard, and Campus filtering.
 */
export const UGANDA_UNIVERSITIES: UniversityEntry[] = [
  { value: 'Makerere University', label: 'Makerere University' },
  { value: 'Kyambogo University', label: 'Kyambogo University' },
  { value: 'MUBS', label: 'Makerere University Business School (MUBS)' },
  { value: 'Uganda Christian University', label: 'Uganda Christian University (UCU)' },
  { value: 'KIU', label: 'Kampala International University (KIU)' },
  { value: 'Nkumba University', label: 'Nkumba University' },
  { value: 'International University of East Africa (IUEA)', label: 'International University of East Africa (IUEA)' },
  { value: 'Uganda Martyrs University (UMU)', label: 'Uganda Martyrs University (UMU)' },
  { value: 'Ndejje University', label: 'Ndejje University' },
  { value: 'Bugema University', label: 'Bugema University' },
  { value: 'Islamic University in Uganda (IUIU)', label: 'Islamic University in Uganda (IUIU)' },
  { value: 'Kampala University', label: 'Kampala University' },
  { value: 'Cavendish University Uganda', label: 'Cavendish University Uganda' },
  { value: 'St. Lawrence University (SLAU)', label: 'St. Lawrence University (SLAU)' },
  { value: 'Muteesa I Royal University', label: 'Muteesa I Royal University' },
  { value: 'Victoria University', label: 'Victoria University' },
  { value: 'ISBAT University', label: 'ISBAT University' },
  { value: 'University of Kisubi (UniK)', label: 'University of Kisubi (UniK)' },
  { value: 'Clarke International University (CIU)', label: 'Clarke International University (CIU)' },
  { value: 'King Ceasor University', label: 'King Ceasor University' },
  { value: 'Team University', label: 'Team University' },
  { value: 'Africa Renewal University', label: 'Africa Renewal University' },
  { value: 'Uganda Technology and Management University (UTAMU)', label: 'Uganda Technology and Management University (UTAMU)' },
  { value: 'Aga Khan University', label: 'Aga Khan University' },
  { value: 'Avance International University', label: 'Avance International University' },
  { value: 'Ernest Cook University', label: 'Ernest Cook University' },
  { value: 'Seeta University', label: 'Seeta University' },
  { value: 'Apex International University', label: 'Apex International University' },
  { value: 'African Bible University', label: 'African Bible University' },
  { value: "St. Peter's University (SPU)", label: "St. Peter's University (SPU)" },
  { value: 'Limkokwing University of Creative Technology', label: 'Limkokwing University of Creative Technology' },
  { value: 'Nexus International University', label: 'Nexus International University' },
];

/** Resolve any raw campus/university string to its canonical value in UGANDA_UNIVERSITIES. */
export function resolveUniversityValue(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();

  // Exact match by value or label first
  const exact = UGANDA_UNIVERSITIES.find(
    u => u.value.toLowerCase() === lower || u.label.toLowerCase() === lower
  );
  if (exact) return exact.value;

  // Common legacy/shorthand aliases
  if (lower.includes('mubs') || lower.includes('business school')) return 'MUBS';
  if (lower.includes('makerere')) return 'Makerere University';
  if (lower.includes('kyambogo') || lower === 'kyu') return 'Kyambogo University';
  if (lower.includes('christian') || lower.includes('ucu') || lower.includes('mukono')) {
    return 'Uganda Christian University';
  }
  if (lower.includes('kiu') || lower.includes('kampala international') || lower.includes('kansanga')) {
    return 'KIU';
  }

  // Fallback: match by abbreviation in parentheses or substring
  const byPartial = UGANDA_UNIVERSITIES.find(
    u => u.label.toLowerCase().includes(lower) || lower.includes(u.value.toLowerCase())
  );
  return byPartial ? byPartial.value : trimmed;
}

/** Get the exact display label for a stored campus/university value. */
export function getUniversityLabel(raw?: string | null): string {
  if (!raw) return '';
  const resolved = resolveUniversityValue(raw);
  const found = UGANDA_UNIVERSITIES.find(u => u.value === resolved);
  return found ? found.label : raw.trim();
}

/** Check whether a hostel's campus matches a selected university filter. */
export function matchesUniversity(hostelCampus?: string | null, selectedCampus?: string | null): boolean {
  if (!selectedCampus || !selectedCampus.trim()) return true;
  if (!hostelCampus || !hostelCampus.trim()) return false;
  const normHostel = resolveUniversityValue(hostelCampus).toLowerCase();
  const normSelected = resolveUniversityValue(selectedCampus).toLowerCase();
  if (normHostel === normSelected) return true;
  return (
    hostelCampus.toLowerCase().includes(selectedCampus.toLowerCase()) ||
    selectedCampus.toLowerCase().includes(hostelCampus.toLowerCase())
  );
}

/** Sort an array of campus names in the exact official UGANDA_UNIVERSITIES order. */
export function sortUniversitiesByOfficialOrder(campuses: string[]): string[] {
  const rank = (name: string): number => {
    const resolved = resolveUniversityValue(name).toLowerCase();
    const idx = UGANDA_UNIVERSITIES.findIndex(
      u => u.value.toLowerCase() === resolved || u.label.toLowerCase() === name.toLowerCase()
    );
    return idx === -1 ? 9999 : idx;
  };
  return [...campuses].sort((a, b) => {
    const diff = rank(a) - rank(b);
    return diff !== 0 ? diff : a.localeCompare(b);
  });
}

