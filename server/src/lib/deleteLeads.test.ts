import { describe, expect, it } from 'vitest';
import { deleteLeadsCascade } from './deleteLeads.js';

/** In-memory tables keyed by Prisma model name; deleteMany understands the filters deleteLeads uses. */
function fakeDb(seed: Record<string, any[]>) {
  const tables: Record<string, any[]> = structuredClone(seed);
  const matches = (row: any, where: any): boolean => {
    if (where.OR) return where.OR.some((w: any) => matches(row, w));
    return Object.entries(where).every(([k, cond]: [string, any]) => {
      if (cond.in) return cond.in.includes(row[k]);
      if (cond.startsWith) return String(row[k]).startsWith(cond.startsWith);
      return row[k] === cond;
    });
  };
  const model = (name: string) => ({
    findMany: async ({ where }: any) => (tables[name] ?? []).filter((r) => matches(r, where)),
    deleteMany: async ({ where }: any) => {
      const before = tables[name] ?? [];
      tables[name] = before.filter((r) => !matches(r, where));
      return { count: before.length - tables[name].length };
    },
  });
  const names = ['lead', 'project', 'nPSResponse', 'discountRequest', 'collection', 'projectAttentionFlag',
    'leadAttentionFlag', 'activityLog', 'notificationLog', 'smsLog', 'truePulseCall', 'emailDraft'];
  const tx = Object.fromEntries(names.map((n) => [n, model(n)]));
  return { tables, db: { $transaction: async (fn: any) => fn(tx) } };
}

describe('deleteLeadsCascade', () => {
  it('removes the chosen leads with their projects, logs and drafts, and leaves other leads alone', async () => {
    const { db, tables } = fakeDb({
      lead: [{ id: 'a' }, { id: 'b' }, { id: 'keep' }],
      project: [{ id: 'p1', leadId: 'a' }, { id: 'p2', leadId: 'keep' }],
      collection: [{ id: 'c1', projectId: 'p1' }, { id: 'c2', projectId: 'p2' }],
      projectAttentionFlag: [{ id: 'f1', projectId: 'p1' }],
      nPSResponse: [{ id: 'n1', leadId: 'a', projectId: 'p1' }, { id: 'n2', leadId: 'keep', projectId: null }],
      discountRequest: [{ id: 'd1', leadId: 'b' }],
      leadAttentionFlag: [{ id: 'lf', leadId: 'b' }],
      activityLog: [{ id: 'l1', leadId: 'a' }, { id: 'l2', leadId: null }, { id: 'l3', leadId: 'keep' }],
      notificationLog: [{ id: 'nl', leadId: 'b' }],
      smsLog: [{ id: 's', leadId: 'a' }],
      truePulseCall: [{ id: 't', leadId: 'b' }],
      emailDraft: [{ key: 'a::ON_HOLD' }, { key: 'keep::MOM::m1' }],
    });
    expect(await deleteLeadsCascade(db, ['a', 'b', 'a'])).toBe(2);
    expect(tables.lead.map((r) => r.id)).toEqual(['keep']);
    expect(tables.project.map((r) => r.id)).toEqual(['p2']);
    expect(tables.collection.map((r) => r.id)).toEqual(['c2']);
    expect(tables.projectAttentionFlag).toEqual([]);
    expect(tables.nPSResponse.map((r) => r.id)).toEqual(['n2']);
    expect(tables.discountRequest).toEqual([]);
    expect(tables.leadAttentionFlag).toEqual([]);
    expect(tables.activityLog.map((r) => r.id)).toEqual(['l2', 'l3']);
    expect(tables.notificationLog).toEqual([]);
    expect(tables.smsLog).toEqual([]);
    expect(tables.truePulseCall).toEqual([]);
    expect(tables.emailDraft.map((r) => r.key)).toEqual(['keep::MOM::m1']);
  });

  it('does nothing for an empty list', async () => {
    const { db, tables } = fakeDb({ lead: [{ id: 'a' }] });
    expect(await deleteLeadsCascade(db, [])).toBe(0);
    expect(tables.lead).toHaveLength(1);
  });
});
