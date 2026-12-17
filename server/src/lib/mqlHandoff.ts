/**
 * Who should be the Business Lead when someone who is not a CRE moves a lead
 * from Effective Lead to MQL and the lead has no BL yet (Annie, 17 Dec 2026:
 * leads moved this way were left without a BL).
 *
 * - A BL who qualifies the lead keeps it: it was already in their team.
 * - A designer's lead goes to the designer's own BL.
 * - Anyone else (Branch Head, or a designer with no BL) → null, meaning the
 *   next BL in turn under Admin → Lead Routing & Access, like a CRE's lead.
 */
export function ownBlForQualification(user: { id: string; role: string; blId?: string | null }): string | null {
  if (user.role === 'BL') return user.id;
  if (user.role === 'DESIGNER') return user.blId ?? null;
  return null;
}
