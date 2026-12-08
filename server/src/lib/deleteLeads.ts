/**
 * Permanently deletes leads and everything that hangs off them (Leads screen →
 * "Delete selected", Branch Head only). Most child rows go with the lead by
 * cascade; the rows below don't, so they are removed first, in this order:
 *  - projects and what depends on them (collections, attention flags, NPS),
 *  - discount requests, lead attention flags,
 *  - activity / notification / SMS logs and True Pulse calls for these leads
 *    (they would otherwise stay behind pointing at nothing),
 *  - unsent email drafts, whose key starts with "<lead id>::".
 * All in one transaction: either every lead goes, or none does.
 */
export const BULK_DELETE_MAX = 5000;

export async function deleteLeadsCascade(db: any, ids: string[]): Promise<number> {
  const leadIds = [...new Set(ids)].filter((id) => typeof id === 'string' && id.length > 0);
  if (leadIds.length === 0) return 0;
  return db.$transaction(async (tx: any) => {
    const inLeads = { leadId: { in: leadIds } };
    const projects = await tx.project.findMany({ where: inLeads, select: { id: true } });
    const projectIds = projects.map((p: { id: string }) => p.id);
    const inProjects = { projectId: { in: projectIds } };

    await tx.nPSResponse.deleteMany({ where: projectIds.length ? { OR: [inLeads, inProjects] } : inLeads });
    await tx.discountRequest.deleteMany({ where: inLeads });
    if (projectIds.length) {
      await tx.collection.deleteMany({ where: inProjects });
      await tx.projectAttentionFlag.deleteMany({ where: inProjects });
      await tx.project.deleteMany({ where: { id: { in: projectIds } } });
    }
    await tx.leadAttentionFlag.deleteMany({ where: inLeads });
    await tx.activityLog.deleteMany({ where: inLeads });
    await tx.notificationLog.deleteMany({ where: inLeads });
    await tx.smsLog.deleteMany({ where: inLeads });
    await tx.truePulseCall.deleteMany({ where: inLeads });
    await tx.emailDraft.deleteMany({ where: { OR: leadIds.map((id) => ({ key: { startsWith: `${id}::` } })) } });
    const { count } = await tx.lead.deleteMany({ where: { id: { in: leadIds } } });
    return count;
  }, { timeout: 60_000 });
}
