import { describe, it, expect } from 'vitest';
import { formatProgramme } from '@/utils/programme.js';

describe('programme formatter', () => {
  it('maps bsc-computing to readable label', () => {
    expect(formatProgramme('bsc-computing')).toBe('HSWB Health and Social Wellness');
  });

  it('maps bsc-data-science to readable label', () => {
    expect(formatProgramme('bsc-data-science')).toBe('HSWB Health Technology and Informatics');
  });

  it('returns original value when mapping is unknown', () => {
    expect(formatProgramme('custom-programme')).toBe('custom-programme');
  });

  it('returns empty string for empty input', () => {
    expect(formatProgramme('')).toBe('');
  });
});
