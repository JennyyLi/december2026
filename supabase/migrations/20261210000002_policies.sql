-- Row-level security: each signed-in user reaches only their own rows (FR-013).

alter table public.field enable row level security;
alter table public.field_option enable row level security;
alter table public.answer enable row level security;

revoke all on public.field, public.field_option, public.answer from anon;
grant select, insert, update, delete on public.field, public.field_option, public.answer to authenticated;

create policy field_owner on public.field
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy field_option_owner on public.field_option
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.field f where f.id = field_id and f.user_id = (select auth.uid()))
  );

create policy answer_owner on public.answer
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.field f where f.id = field_id and f.user_id = (select auth.uid()))
  );
