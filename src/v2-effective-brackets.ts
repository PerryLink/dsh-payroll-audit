export interface PayrollBracketSnapshot {
  snapshotId: string;
  effectiveFrom: string;
  effectiveTo?: string;
  standardDeductionFen: bigint;
  socialCapFen: bigint;
}

/**
 * Exact BigInt fen-level payroll net calculation using effective-date pinned parameter snapshots.
 */
export function computeFixedPayrollNetFen(input: {
  grossFen: bigint;
  socialDeductionFen: bigint;
  taxFen: bigint;
  snapshot: PayrollBracketSnapshot;
}): {
  netFen: bigint;
  cappedSocialFen: bigint;
  snapshotId: string;
} {
  const cappedSocialFen =
    input.socialDeductionFen > input.snapshot.socialCapFen
      ? input.snapshot.socialCapFen
      : input.socialDeductionFen;
  const netFen = input.grossFen - cappedSocialFen - input.taxFen;
  return {
    netFen,
    cappedSocialFen,
    snapshotId: input.snapshot.snapshotId,
  };
}
