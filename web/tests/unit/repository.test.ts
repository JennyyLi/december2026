import { JournalError } from '../../src/domain/errors';
import { LocalBackend } from '../../src/data/localBackend';
import { Journal } from '../../src/data/repository';
import { today } from '../../src/domain/dates';

const newJournal = () => new Journal(new LocalBackend(localStorage, `test-${Math.random()}`));

async function rejects(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return (e as JournalError).code;
  }
}

describe('journal repository', () => {
  it('starts with six starter fields covering all four types (FR-010)', async () => {
    const fields = await newJournal().listFields();
    expect(fields.map((f) => f.label)).toEqual([
      'Walked 5,000 steps',
      'Slept 8 hours',
      'Read the Bible',
      'Supplements taken',
      'Mood',
      'One thing I am grateful for',
    ]);
    expect(new Set(fields.map((f) => f.type))).toEqual(
      new Set(['yes_no', 'multi_choice', 'single_choice', 'free_text']),
    );
  });

  it('adds fields at the end and validates them (US2 scenarios 1, 2, 6)', async () => {
    const j = newJournal();
    const f = await j.createField({
      label: 'Energy',
      type: 'single_choice',
      options: [{ label: 'High' }, { label: 'Low' }],
    });
    const fields = await j.listFields();
    expect(fields.at(-1)?.id).toBe(f.id);
    expect(f.options.map((o) => o.label)).toEqual(['High', 'Low']);
    expect(await rejects(j.createField({ label: ' ', type: 'yes_no' }))).toBe('EMPTY_LABEL');
    expect(
      await rejects(
        j.createField({ label: 'X', type: 'multi_choice', options: [{ label: 'one' }] }),
      ),
    ).toBe('TOO_FEW_OPTIONS');
  });

  it('reorders fields (US2 scenario 3)', async () => {
    const j = newJournal();
    const [first, second] = await j.listFields();
    await j.moveField(second!.id, 'up');
    const after = await j.listFields();
    expect(after[0]!.id).toBe(second!.id);
    expect(after[1]!.id).toBe(first!.id);
  });

  it('keeps past answers when a field is renamed or removed (US2 scenarios 4, 5; FR-008)', async () => {
    const j = newJournal();
    const day = today();
    const mood = (await j.listFields()).find((f) => f.label === 'Mood')!;
    const good = mood.options.find((o) => o.label === 'Good')!;
    await j.writeAnswer(day, mood, good.id);

    await j.saveField(mood.id, {
      label: 'How I feel',
      type: 'single_choice',
      options: mood.options.map((o) => ({
        id: o.id,
        label: o.id === good.id ? 'Pretty good' : o.label,
      })),
    });
    let d = await j.getDay(day);
    const item = d.fields.find((f) => f.field.id === mood.id)!;
    expect(item.field.label).toBe('How I feel');
    expect(item.field.options.find((o) => o.id === good.id)!.label).toBe('Pretty good');
    expect(item.answer?.value).toBe(good.id);

    await j.archiveField(mood.id);
    expect((await j.listFields()).some((f) => f.id === mood.id)).toBe(false);
    d = await j.getDay(day);
    expect(d.fields.find((f) => f.field.id === mood.id)?.answer?.value).toBe(good.id);
  });

  it('asks before changing the type of a field with answers, then keeps old answers as recorded (FR-009)', async () => {
    const j = newJournal();
    const day = today();
    const bible = (await j.listFields()).find((f) => f.label === 'Read the Bible')!;
    await j.writeAnswer(day, bible, true);
    const draft = {
      label: bible.label,
      type: 'single_choice' as const,
      options: [{ label: 'Morning' }, { label: 'Evening' }],
    };
    expect(await j.saveField(bible.id, draft)).toEqual({ needsConfirmation: true });
    const result = await j.saveField(bible.id, draft, { confirmed: true });
    expect(result.needsConfirmation).toBe(false);
    const item = (await j.getDay(day)).fields.find((f) => f.field.id === bible.id)!;
    expect(item.field.type).toBe('single_choice');
    expect(item.readOnly).toBe(true);
    expect(item.answer).toMatchObject({ valueType: 'yes_no', value: true });
  });

  it('changes type without asking when there are no answers', async () => {
    const j = newJournal();
    const sleep = (await j.listFields()).find((f) => f.label === 'Slept 8 hours')!;
    const result = await j.saveField(sleep.id, { label: 'Sleep notes', type: 'free_text' });
    expect(result.needsConfirmation).toBe(false);
  });

  it('removes options without losing answers and keeps at least two (FR-003)', async () => {
    const j = newJournal();
    const day = today();
    const sup = (await j.listFields()).find((f) => f.label === 'Supplements taken')!;
    const [vitD, omega, mag] = sup.options;
    await j.writeAnswer(day, sup, [vitD!.id, omega!.id]);
    await j.archiveOption(sup.id, vitD!.id);
    expect(await rejects(j.archiveOption(sup.id, omega!.id))).toBe('TOO_FEW_OPTIONS');
    const item = (await j.getDay(day)).fields.find((f) => f.field.id === sup.id)!;
    expect(item.answer?.value).toEqual([vitD!.id, omega!.id]);
    expect(item.field.options.find((o) => o.id === vitD!.id)!.archivedAt).not.toBeNull();
    expect(mag).toBeDefined();
  });

  it('restores removed fields, at the end or at their old place for undo', async () => {
    const j = newJournal();
    const fields = await j.listFields();
    const first = fields[0]!;
    await j.archiveField(first.id);
    await j.restoreField(first.id, { position: first.position });
    expect((await j.listFields())[0]!.id).toBe(first.id);
    await j.archiveField(first.id);
    await j.restoreField(first.id);
    expect((await j.listFields()).at(-1)!.id).toBe(first.id);
  });

  it('refuses future days and answers on removed fields (FR-007)', async () => {
    const j = newJournal();
    const f = (await j.listFields())[0]!;
    expect(await rejects(j.getDay('2999-01-01'))).toBe('FUTURE_DATE');
    await j.archiveField(f.id);
    expect(await rejects(j.checkAnswer(today(), f.id, true))).toBe('FIELD_ARCHIVED');
  });

  it('clears an answer when the value is emptied', async () => {
    const j = newJournal();
    const day = today();
    const text = (await j.listFields()).find((f) => f.type === 'free_text')!;
    await j.writeAnswer(day, text, 'Sunshine');
    await j.writeAnswer(day, text, '');
    expect((await j.getDay(day)).fields.find((f) => f.field.id === text.id)!.answer).toBeNull();
  });
});
