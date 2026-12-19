import { describe, expect, it } from 'vitest';
import { computeFixedPayrollNetFen } from '../src/v2-effective-brackets.js';

describe('dsh-payroll-audit v2 fixed-point fen payroll calculation', () => {
  it('caps social deductions and computes exact BigInt net fen with snapshot pinning', () => {
    const out = computeFixedPayrollNetFen({
      grossFen: 2_000_000n,
      socialDeductionFen: 400_000n,
      taxFen: 150_000n,
      snapshot: {
        snapshotId: 'cn-sh-2026-07',
        effectiveFrom: '2026-07-01',
        standardDeductionFen: 500_000n,
        socialCapFen: 350_000n,
      },
    });
    expect(out.cappedSocialFen).toBe(350_000n);
    expect(out.netFen).toBe(1_500_000n);
    expect(out.snapshotId).toBe('cn-sh-2026-07');
  });
});
