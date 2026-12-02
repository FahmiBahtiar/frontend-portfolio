import type { LanyardData } from '@/lib/types/admin';

export type PassportCardData = Omit<LanyardData, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
  createdAt?: string;
  updatedAt?: string;
};

const MRZ_LINE_LENGTH = 44;
const ICAO_WEIGHTS = [7, 3, 1] as const;

const MONTH_MAP: Record<string, string> = {
  JAN: '01',
  FEB: '02',
  MAR: '03',
  APR: '04',
  MAY: '05',
  JUN: '06',
  JUL: '07',
  AUG: '08',
  SEP: '09',
  OCT: '10',
  NOV: '11',
  DEC: '12',
};

function sanitizeMrzToken(value: string | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '<')
    .replace(/^<+|<+$/g, '');
}

function padOrTrim(value: string, length: number): string {
  if (value.length >= length) {
    return value.slice(0, length);
  }
  return value.padEnd(length, '<');
}

function parseMrzDate(value: string | undefined): string {
  if (!value) return '<<<<<<';
  const trimmed = value.trim().toUpperCase();
  if (trimmed === 'PERMANENT') return '991231';

  // Match "01 OCT 2025" or "1 OCT 2025"
  const dmyMatch = trimmed.match(/^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = MONTH_MAP[dmyMatch[2]];
    const year = dmyMatch[3].slice(-2);
    if (month) return `${year}${month}${day}`;
  }

  // Match "2025-10-01" or "2025/10/01"
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[1].slice(-2)}${isoMatch[2]}${isoMatch[3]}`;
  }

  return '<<<<<<';
}

function charToIcaoValue(ch: string): number {
  if (ch === '<') return 0;
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48; // 0-9
  if (code >= 65 && code <= 90) return code - 55; // A=10..Z=35
  return 0;
}

export function computeIcaoCheckDigit(field: string): string {
  if (!field || /^<+$/.test(field)) return '<';
  let sum = 0;
  for (let i = 0; i < field.length; i += 1) {
    sum += charToIcaoValue(field[i]) * ICAO_WEIGHTS[i % 3];
  }
  return String(sum % 10);
}

export function formatPassportSex(sex?: string): string {
  if (sex === 'M') return 'M / L';
  if (sex === 'F') return 'F / P';
  return '—';
}

export function extractIssueYear(dateOfIssue?: string): string {
  if (!dateOfIssue) return '';
  const match = dateOfIssue.match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : '';
}

export function formatPassportMrz(
  data: Pick<
    PassportCardData,
    'type' | 'countryCode' | 'surname' | 'givenNames' | 'passportNo' | 'dateOfBirth' | 'sex' | 'dateOfExpiry'
  >
): { line1: string; line2: string } {
  const docLetter = sanitizeMrzToken(data.type).replace(/[^A-Z]/g, '').slice(0, 1) || 'P';
  const docCode = `${docLetter}<`;
  const country = padOrTrim(sanitizeMrzToken(data.countryCode).replace(/[^A-Z]/g, ''), 3);

  const surname = sanitizeMrzToken(data.surname);
  const givenNames = sanitizeMrzToken(data.givenNames);
  const fullName = givenNames ? `${surname}<<${givenNames}` : surname;
  const line1 = `${docCode}${country}${padOrTrim(fullName, MRZ_LINE_LENGTH - 5)}`;

  const rawPassportNo = sanitizeMrzToken(data.passportNo).replace(/</g, '');
  const passportNo = rawPassportNo.length > 14 ? rawPassportNo.slice(0, 14) : rawPassportNo.padEnd(Math.max(9, rawPassportNo.length), '<');
  const dob = parseMrzDate(data.dateOfBirth);
  const dobCheck = computeIcaoCheckDigit(dob);
  const sexChar = data.sex === 'M' || data.sex === 'F' ? data.sex : '<';
  const expiry = parseMrzDate(data.dateOfExpiry);
  const expiryCheck = computeIcaoCheckDigit(expiry);

  const corePrefix = `${passportNo}<${country}${dob}${dobCheck}${sexChar}${expiry}${expiryCheck}`;
  const compositeCheck = computeIcaoCheckDigit(`${passportNo}${dob}${dobCheck}${expiry}${expiryCheck}`);
  const fillerLength = Math.max(0, MRZ_LINE_LENGTH - corePrefix.length - 1);
  const line2 = `${corePrefix}${'<'.repeat(fillerLength)}${compositeCheck}`.slice(0, MRZ_LINE_LENGTH);

  return { line1, line2 };
}
