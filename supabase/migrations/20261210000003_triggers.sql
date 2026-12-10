-- updated_at on answers, and starter fields for every new account (FR-010).

create function public.touch_answer_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger answer_touch_updated_at
  before insert or update on public.answer
  for each row execute function public.touch_answer_updated_at();

create function public.create_starter_fields(target_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  supplements uuid;
  mood uuid;
begin
  insert into public.field (user_id, label, type, position) values
    (target_user, 'Walked 5,000 steps', 'yes_no', 1),
    (target_user, 'Slept 8 hours', 'yes_no', 2),
    (target_user, 'Read the Bible', 'yes_no', 3);

  insert into public.field (user_id, label, type, position)
    values (target_user, 'Supplements taken', 'multi_choice', 4) returning id into supplements;
  insert into public.field_option (user_id, field_id, label, position) values
    (target_user, supplements, 'Vitamin D', 1),
    (target_user, supplements, 'Omega-3', 2),
    (target_user, supplements, 'Magnesium', 3);

  insert into public.field (user_id, label, type, position)
    values (target_user, 'Mood', 'single_choice', 5) returning id into mood;
  insert into public.field_option (user_id, field_id, label, position) values
    (target_user, mood, 'Great', 1),
    (target_user, mood, 'Good', 2),
    (target_user, mood, 'Okay', 3),
    (target_user, mood, 'Low', 4);

  insert into public.field (user_id, label, type, position)
    values (target_user, 'One thing I am grateful for', 'free_text', 6);
end;
$$;

revoke all on function public.create_starter_fields(uuid) from public, anon, authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.create_starter_fields(new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
