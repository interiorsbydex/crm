import { describe, expect, it } from 'vitest';
import { ownBlForQualification } from './mqlHandoff.js';

describe('ownBlForQualification', () => {
  it('keeps the lead with the BL who qualified it', () => {
    expect(ownBlForQualification({ id: 'bl-1', role: 'BL' })).toBe('bl-1');
  });
  it("gives a designer's lead to the designer's own BL", () => {
    expect(ownBlForQualification({ id: 'd-1', role: 'DESIGNER', blId: 'bl-2' })).toBe('bl-2');
  });
  it('falls back to the next BL in turn for a designer with no BL and for the Branch Head', () => {
    expect(ownBlForQualification({ id: 'd-2', role: 'DESIGNER', blId: null })).toBeNull();
    expect(ownBlForQualification({ id: 'bh', role: 'BRANCH_HEAD' })).toBeNull();
  });
});
