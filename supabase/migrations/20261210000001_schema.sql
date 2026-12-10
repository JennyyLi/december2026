-- Journal schema (specs/001-customisable-journal/data-model.md)

create table public.field (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 200),
  type text not null check (type in ('yes_no', 'single_choice', 'multi_choice', 'free_text')),
  hint text check (hint is null or char_length(hint) <= 200),
  position integer not null,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index field_user_idx on public.field (user_id, position);

create table public.field_option (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  field_id uuid not null references public.field (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 100),
  position integer not null,
  archived_at timestamptz
);
create index field_option_field_idx on public.field_option (field_id, position);
create index field_option_user_idx on public.field_option (user_id);

create table public.answer (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  field_id uuid not null references public.field (id) on delete cascade,
  value_type text not null check (value_type in ('yes_no', 'single_choice', 'multi_choice', 'free_text')),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, day, field_id),
  -- The app blocks days after the user's local today; the server allows one day of slack for time zones.
  constraint answer_not_future check (day <= ((now() at time zone 'utc')::date + 1)),
  constraint answer_value_shape check (
    (value_type = 'yes_no' and jsonb_typeof(value) = 'boolean')
    or (value_type = 'single_choice' and jsonb_typeof(value) = 'string')
    or (value_type = 'multi_choice' and jsonb_typeof(value) = 'array')
    or (value_type = 'free_text' and jsonb_typeof(value) = 'string'
        and char_length(value #>> '{}') <= 10000)
  )
);
create index answer_field_idx on public.answer (field_id);
