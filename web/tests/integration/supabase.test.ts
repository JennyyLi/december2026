// Runs against the local Supabase stack: `npx supabase start` and `npx supabase functions serve`.
// Uses the local stack's well-known development keys (from `npx supabase status`).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SupabaseBackend } from '../../src/data/supabaseBackend';
import { Journal } from '../../src/data/repository';
import { today } from '../../src/domain/dates';

const URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const ANON = process.env.SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });

async function newUser(): Promise<{ client: SupabaseClient; id: string; email: string }> {
  const email = `test-${crypto.randomUUID()}@example.test`;
  const password = crypto.randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  const client = createClient(URL, ANON, { auth: { persistSession: false } });
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { client, id: data.user.id, email };
}

describe.runIf(ANON && SERVICE)('Supabase backend (local stack)', () => {
  it('gives a new account the starter fields and saves answers (FR-010, FR-018)', async () => {
    const { client } = await newUser();
    const journal = new Journal(new SupabaseBackend(client));
    const fields = await journal.listFields();
    expect(fields.map((f) => f.label)).toContain('Read the Bible');

    const bible = fields.find((f) => f.label === 'Read the Bible')!;
    await journal.writeAnswer(today(), bible, true);
    await journal.writeAnswer(today(), bible, false);

    // A second "computer" signed in as the same user sees the same journal.
    const day = await new Journal(new SupabaseBackend(client)).getDay(today());
    expect(day.fields.find((f) => f.field.id === bible.id)!.answer?.value).toBe(false);
  });

  it('customises fields and keeps past answers across type changes (FR-008, FR-009)', async () => {
    const { client } = await newUser();
    const journal = new Journal(new SupabaseBackend(client));
    const field = await journal.createField({
      label: 'Breakfast',
      type: 'multi_choice',
      options: [{ label: 'Eggs' }, { label: 'Toast' }, { label: 'Fruit' }],
    });
    await journal.writeAnswer(today(), field, [field.options[0]!.id]);
    const draft = { label: 'Breakfast notes', type: 'free_text' as const };
    expect(await journal.saveField(field.id, draft)).toEqual({ needsConfirmation: true });
    await journal.saveField(field.id, draft, { confirmed: true });
    const item = (await journal.getDay(today())).fields.find((f) => f.field.id === field.id)!;
    expect(item.readOnly).toBe(true);
    expect(item.answer?.valueType).toBe('multi_choice');

    await journal.archiveField(field.id);
    const exported = await journal.exportData();
    expect(exported.fields.find((f) => f.id === field.id)?.archivedAt).not.toBeNull();
    expect(exported.answers.some((a) => a.fieldId === field.id)).toBe(true);
  });

  it('keeps each account private (FR-013)', async () => {
    const a = await newUser();
    const b = await newUser();
    const aFields = await new SupabaseBackend(a.client).loadFields();
    const bFields = await new SupabaseBackend(b.client).loadFields();
    expect(bFields.some((f) => aFields.some((x) => x.id === f.id))).toBe(false);

    const upd = await b.client
      .from('field')
      .update({ label: 'hacked' })
      .eq('id', aFields[0]!.id)
      .select();
    expect(upd.data).toEqual([]);
    const ins = await b.client
      .from('answer')
      .insert({ day: today(), field_id: aFields[0]!.id, value_type: 'yes_no', value: true });
    expect(ins.error?.code).toBe('42501');
  });

  it('rejects future days on the server too', async () => {
    const { client } = await newUser();
    const backend = new SupabaseBackend(client);
    const f = (await backend.loadFields())[0]!;
    await expect(
      backend.upsertAnswer({ day: '2999-01-01', fieldId: f.id, valueType: 'yes_no', value: true }),
    ).rejects.toMatchObject({ code: 'FUTURE_DATE' });
  });

  it('deletes the account and all its data permanently (FR-020)', async () => {
    const { client, id } = await newUser();
    const journal = new Journal(new SupabaseBackend(client));
    const f = (await journal.listFields())[0]!;
    await journal.writeAnswer(today(), f, true);

    const { error } = await client.functions.invoke('delete-account', { method: 'POST' });
    expect(error).toBeNull();

    const user = await admin.auth.admin.getUserById(id);
    expect(user.data.user).toBeNull();
    const left = await admin
      .from('field')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', id);
    expect(left.count).toBe(0);
    const answers = await admin
      .from('answer')
      .select('day', { count: 'exact', head: true })
      .eq('user_id', id);
    expect(answers.count).toBe(0);
  });

  it('refuses account deletion without a session', async () => {
    const anon = createClient(URL, ANON, { auth: { persistSession: false } });
    const { error } = await anon.functions.invoke('delete-account', { method: 'POST' });
    expect((error as { context?: Response }).context?.status).toBe(401);
  });
});
