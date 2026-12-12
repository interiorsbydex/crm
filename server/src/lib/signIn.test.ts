import { describe, expect, it, vi } from 'vitest';
import { setSignIn } from './signIn.js';

function fakeAdmin(existing: Array<{ id: string; email: string }>, updateError: { message: string } | null = null) {
  const updateUserById = vi.fn(async () => ({ error: updateError }));
  const createUser = vi.fn(async ({ email }: { email: string }) => (existing.some((u) => u.email === email)
    ? { data: { user: null }, error: { message: 'already registered' } }
    : { data: { user: { id: 'new-id' } }, error: null }));
  const listUsers = vi.fn(async () => ({ data: { users: existing }, error: null }));
  return { auth: { admin: { createUser, updateUserById, listUsers } } };
}

describe('setSignIn', () => {
  it('creates a sign-in for a new email', async () => {
    const admin = fakeAdmin([]);
    expect(await setSignIn(admin, 'a@x.com', 'pw')).toBe('new-id');
    expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
  });

  it.each([['pending-123'], [undefined]])('links an existing sign-in when the CRM user has %s', async (linked) => {
    const admin = fakeAdmin([{ id: 'other', email: 'b@x.com' }, { id: 'old-id', email: 'a@x.com' }]);
    expect(await setSignIn(admin, 'a@x.com', 'pw', linked)).toBe('old-id');
    expect(admin.auth.admin.updateUserById).toHaveBeenCalledWith('old-id', { password: 'pw', email_confirm: true });
  });

  it('uses the linked sign-in directly when there is one', async () => {
    const admin = fakeAdmin([{ id: 'old-id', email: 'a@x.com' }]);
    expect(await setSignIn(admin, 'a@x.com', 'pw', 'old-id')).toBe('old-id');
    expect(admin.auth.admin.listUsers).not.toHaveBeenCalled();
  });

  it('returns null when the password could not be saved', async () => {
    const admin = fakeAdmin([{ id: 'old-id', email: 'a@x.com' }], { message: 'weak password' });
    expect(await setSignIn(admin, 'a@x.com', 'pw', 'old-id')).toBeNull();
  });
});
