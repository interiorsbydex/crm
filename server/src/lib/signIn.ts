/**
 * Makes sure `email` has a Supabase sign-in with this password, and returns its
 * id (null if that failed). The email may already have a sign-in that the CRM
 * user isn't linked to (e.g. made earlier on dev, which shares the same
 * Supabase project), so an existing one is looked up by email.
 */
export async function setSignIn(admin: any, email: string, password: string, linkedId?: string | null): Promise<string | null> {
  try {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (data?.user?.id) return data.user.id;
    console.warn('[sign-in] create error:', error?.message);

    const id = linkedId && !linkedId.startsWith('pending-') ? linkedId : await findSignInId(admin, email);
    if (!id) return null;
    const { error: updErr } = await admin.auth.admin.updateUserById(id, { password, email_confirm: true });
    if (updErr) {
      console.warn('[sign-in] password update error:', updErr.message);
      return null;
    }
    return id;
  } catch (e: any) {
    console.warn('[sign-in] failed:', e.message);
    return null;
  }
}

const PER_PAGE = 1000;

async function findSignInId(admin: any, email: string): Promise<string | null> {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) throw error;
    const users: Array<{ id: string; email?: string }> = data?.users ?? [];
    const match = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (users.length < PER_PAGE) return null;
  }
}
