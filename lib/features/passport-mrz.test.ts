import { describe, it, expect } from 'vitest';
import {
  formatPassportMrz,
  formatPassportSex,
  extractIssueYear,
  computeIcaoCheckDigit,
} from './passport-mrz';

describe('passport-mrz', () => {
  describe('computeIcaoCheckDigit', () => {
    it('computes standard ICAO 7-3-1 check digits', () => {
      // Standard ICAO 9303 example: "520727" -> 5*7 + 2*3 + 0*1 + 7*7 + 2*3 + 7*1 = 35+6+0+49+6+7 = 103 -> 3
      expect(computeIcaoCheckDigit('520727')).toBe('3');
      expect(computeIcaoCheckDigit('<<<<<<')).toBe('<');
    });
  });

  describe('formatPassportMrz', () => {
    it('formats two 44-character ICAO-style MRZ lines for portfolio passport data', () => {
      const mrz = formatPassportMrz({
        type: 'P (Service)',
        countryCode: 'IDN',
        passportNo: 'FHM20253333',
        surname: 'ADI NUGROHO',
        givenNames: 'FAHMI BAHTIAR',
        dateOfBirth: 'Secret',
        sex: 'M',
        dateOfExpiry: 'PERMANENT',
      });

      expect(mrz.line1).toHaveLength(44);
      expect(mrz.line2).toHaveLength(44);
      expect(mrz.line1).toBe('P<IDNADI<NUGROHO<<FAHMI<BAHTIAR<<<<<<<<<<<<<');
      expect(mrz.line2.startsWith('FHM20253333<IDN<<<<<<<M991231')).toBe(true);
      expect(mrz.line2).toMatch(/^[A-Z0-9<]{44}$/);
    });

    it('parses standard DD MMM YYYY dates into YYMMDD with check digits', () => {
      const mrz = formatPassportMrz({
        type: 'P',
        countryCode: 'prt',
        passportNo: 'PF2025001',
        surname: 'Keluarga',
        givenNames: 'Your Given Name',
        dateOfBirth: '01 JAN 1990',
        sex: 'F',
        dateOfExpiry: '01 OCT 2033',
      });

      expect(mrz.line1).toHaveLength(44);
      expect(mrz.line2).toHaveLength(44);
      expect(mrz.line1.startsWith('P<PRTKELUARGA<<YOUR<GIVEN<NAME')).toBe(true);
      expect(mrz.line2).toContain('PRT900101');
      expect(mrz.line2).toContain('F331001');
    });

    it('handles empty or missing fields safely without throwing', () => {
      const mrz = formatPassportMrz({
        type: '',
        countryCode: '',
        passportNo: '',
        surname: '',
        givenNames: '',
        dateOfBirth: '',
        sex: 'M',
        dateOfExpiry: '',
      });

      expect(mrz.line1).toHaveLength(44);
      expect(mrz.line2).toHaveLength(44);
      expect(mrz.line1).toMatch(/^[A-Z0-9<]{44}$/);
      expect(mrz.line2).toMatch(/^[A-Z0-9<]{44}$/);
    });
  });

  describe('formatPassportSex', () => {
    it('formats M and F with Indonesian bilingual codes', () => {
      expect(formatPassportSex('M')).toBe('M / L');
      expect(formatPassportSex('F')).toBe('F / P');
      expect(formatPassportSex(undefined)).toBe('—');
    });
  });

  describe('extractIssueYear', () => {
    it('extracts 4-digit year from issue date string', () => {
      expect(extractIssueYear('01 OCT 2025')).toBe('2025');
      expect(extractIssueYear('2023-10-01')).toBe('2023');
      expect(extractIssueYear('')).toBe('');
    });
  });
});
