import { Contact } from '../types/models';

const AVATAR_PALETTE = [
  '#00838F',
  '#0288D1',
  '#7C4DFF',
  '#10B981',
  '#D97706',
  '#E11D48',
  '#4F46E5',
  '#0D9488',
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export function computeContactDisplay(c: {
  firstName: string;
  lastName: string;
  organization: string;
  phoneNumber: string;
}): { displayName: string; initials: string } {
  const displayName =
    c.firstName.trim() && c.lastName.trim()
      ? `${c.firstName.trim()} ${c.lastName.trim()}`
      : c.firstName.trim() ||
        c.lastName.trim() ||
        c.organization.trim() ||
        c.phoneNumber.trim() ||
        'Contact sans nom';

  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  let initials = 'CT';
  if (parts.length >= 2) {
    initials = `${parts[0][0]?.toUpperCase() || ''}${parts[1][0]?.toUpperCase() || ''}`;
  } else if (parts.length === 1 && parts[0].length > 0) {
    initials = parts[0].slice(0, 2).toUpperCase();
  }
  return { displayName, initials };
}

export const SAMPLE_GOOGLE_CONTACTS_CSV = [
  'First Name,Middle Name,Last Name,Phonetic First Name,Phonetic Middle Name,Phonetic Last Name,Name Prefix,Name Suffix,Nickname,File As,Organization Name,Organization Title,Organization Department,Birthday,Notes,Photo,Labels,Phone 1 - Label,Phone 1 - Value,Address 1 - Label,Address 1 - Formatted,Address 1 - Street,Address 1 - City,Address 1 - PO Box,Address 1 - Region,Address 1 - Postal Code,Address 1 - Country,Address 1 - Extended Address,Website 1 - Label,Website 1 - Value,E-mail 1 - Label,E-mail 1 - Value',
  'Nesrin,,Ouis,,,,,,,,,,,,,,* myContacts ::: * starred,Mobile,+1 438-985-5041,Home,4347 Rue De Venise Saint-Leonard QC H1S1G2 Canada,4347 Rue De Venise,Saint-Leonard,,QC,H1S1G2,Canada,app #1,Profile,https://www.canadapages.com/wp/nesrin-ouis-saintleonard-qc-4383809395/,,',
].join('\n');

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function splitCsvRows(csvText: string): string[] {
  const rows: string[] = [];
  let current = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < normalized.length && normalized[i + 1] === '"') {
        current += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if (ch === '\n' && !inQuotes) {
      if (current.trim().length > 0) rows.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) rows.push(current);
  return rows;
}

export function parseGoogleContactsCsv(csvText: string): Omit<Contact, 'id'>[] {
  const rows = splitCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = parseCsvLine(rows[0]).map((h) => h.trim().toLowerCase());
  const findIdx = (...candidates: string[]) => {
    for (const c of candidates) {
      const idx = headers.findIndex((h) => h === c || h.includes(c));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxFirst = findIdx('first name', 'given name', 'prénom');
  const idxMiddle = findIdx('middle name');
  const idxLast = findIdx('last name', 'family name', 'nom');
  const idxOrg = findIdx('organization name', 'company', 'organisation');
  const idxNotes = findIdx('notes');
  const idxLabels = findIdx('labels', 'group membership');
  const idxEmail = findIdx('e-mail 1 - value', 'email 1 - value', 'email');
  const idxPhoneLabel = findIdx('phone 1 - label', 'phone 1 - type');
  const idxPhone = findIdx('phone 1 - value', 'phone');
  const idxAddrFormatted = findIdx('address 1 - formatted', 'address');
  const idxStreet = findIdx('address 1 - street', 'street');
  const idxCity = findIdx('address 1 - city', 'city');
  const idxRegion = findIdx('address 1 - region', 'region');
  const idxPostal = findIdx('address 1 - postal code', 'postal');
  const idxCountry = findIdx('address 1 - country', 'country');
  const idxExtended = findIdx('address 1 - extended address', 'extended');
  const idxProfileUrl = findIdx('website 1 - value', 'website');

  const now = Date.now();
  const parsed: Omit<Contact, 'id'>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cols = parseCsvLine(rows[r]);
    const get = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

    const firstName = get(idxFirst);
    const middleName = get(idxMiddle);
    const lastName = get(idxLast);
    const organization = get(idxOrg);
    const phoneNumber = get(idxPhone);
    const email = get(idxEmail);

    if (!firstName && !lastName && !organization && !phoneNumber && !email) continue;

    const street = get(idxStreet);
    const city = get(idxCity);
    const region = get(idxRegion);
    const postalCode = get(idxPostal);
    const country = get(idxCountry);
    const addressFormatted =
      get(idxAddrFormatted) ||
      [street, city, region, postalCode, country].filter(Boolean).join(' ');

    const labels = get(idxLabels) || '* myContacts';
    const { displayName, initials } = computeContactDisplay({
      firstName,
      lastName,
      organization,
      phoneNumber,
    });

    parsed.push({
      firstName,
      middleName,
      lastName,
      organization,
      phoneNumber,
      phoneLabel: get(idxPhoneLabel) || 'Mobile',
      email,
      addressFormatted,
      street,
      city,
      region,
      postalCode,
      country,
      extendedAddress: get(idxExtended),
      notes: get(idxNotes),
      profileUrl: get(idxProfileUrl),
      labels,
      isStarred: labels.toLowerCase().includes('starred'),
      createdAt: now + r,
      displayName,
      initials,
      avatarColorHex: pickAvatarColor(displayName + phoneNumber),
    });
  }

  return parsed;
}

function escapeCsvCell(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportContactsToGoogleCsv(contacts: Contact[]): string {
  const header =
    'First Name,Middle Name,Last Name,Organization Name,Notes,Labels,Phone 1 - Label,Phone 1 - Value,Address 1 - Formatted,Address 1 - Street,Address 1 - City,Address 1 - Region,Address 1 - Postal Code,Address 1 - Country,Address 1 - Extended Address,Website 1 - Value,E-mail 1 - Value';
  const rows = contacts.map((c) =>
    [
      c.firstName,
      c.middleName,
      c.lastName,
      c.organization,
      c.notes,
      c.labels,
      c.phoneLabel,
      c.phoneNumber,
      c.addressFormatted,
      c.street,
      c.city,
      c.region,
      c.postalCode,
      c.country,
      c.extendedAddress,
      c.profileUrl,
      c.email,
    ]
      .map((cell) => escapeCsvCell(cell || ''))
      .join(',')
  );
  return [header, ...rows].join('\n');
}
