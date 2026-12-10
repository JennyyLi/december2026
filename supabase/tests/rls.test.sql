-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- Two users; the signup trigger gives each six starter fields.
insert into auth.users (id, email, aud, role)
values ('11111111-1111-1111-1111-111111111111', 'a@example.test', 'authenticated', 'authenticated'),
       ('22222222-2222-2222-2222-222222222222', 'b@example.test', 'authenticated', 'authenticated');

select is((select count(*)::int from public.field where user_id = '11111111-1111-1111-1111-111111111111'), 6, 'new user A gets six starter fields');
select is((select count(*)::int from public.field_option where user_id = '11111111-1111-1111-1111-111111111111'), 7, 'starter choice options are created');

-- Act as user A and record an answer.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.field), 6, 'A sees only own fields');
insert into public.answer (day, field_id, value_type, value)
  select current_date, id, 'yes_no', 'true' from public.field where label = 'Read the Bible';
select is((select count(*)::int from public.answer), 1, 'A can save an answer');
select throws_ok(
  $$insert into public.answer (day, field_id, value_type, value)
    select current_date + 5, id, 'yes_no', 'true' from public.field where label = 'Slept 8 hours'$$,
  '23514', null, 'future days are rejected');
select throws_ok(
  $$insert into public.answer (day, field_id, value_type, value)
    select current_date, id, 'yes_no', '"yes"' from public.field where label = 'Slept 8 hours'$$,
  '23514', null, 'value must match its type');

-- Remember one of A's field ids (as the test owner, before switching to B).
reset role;
select set_config('test.a_field', (select id::text from public.field where user_id = '11111111-1111-1111-1111-111111111111' limit 1), true);
set local role authenticated;

-- Act as user B.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*)::int from public.field), 6, 'B sees only own six fields');
select is((select count(*)::int from public.answer), 0, 'B cannot read A''s answers');
select is((select count(*)::int from public.field_option where user_id = '11111111-1111-1111-1111-111111111111'), 0, 'B cannot read A''s options');

update public.field set label = 'hacked' where user_id = '11111111-1111-1111-1111-111111111111';
delete from public.answer where user_id = '11111111-1111-1111-1111-111111111111';

select throws_ok(
  $$insert into public.field (user_id, label, type, position)
    values ('11111111-1111-1111-1111-111111111111', 'x', 'free_text', 9)$$,
  '42501', null, 'B cannot insert a field for A');
select throws_ok(
  $$insert into public.answer (day, field_id, value_type, value)
    values (current_date, current_setting('test.a_field')::uuid, 'yes_no', 'true')$$,
  '42501', null, 'B cannot answer on A''s field');

reset role;
select is((select count(*)::int from public.field where label = 'hacked'), 0, 'B''s update did not touch A''s fields');
select is((select count(*)::int from public.answer where user_id = '11111111-1111-1111-1111-111111111111'), 1, 'B''s delete did not touch A''s answers');

-- Deleting A removes all of A's data.
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is((select count(*)::int from public.field where user_id = '11111111-1111-1111-1111-111111111111'), 0, 'deleting an account removes its data');

select * from finish();
rollback;
