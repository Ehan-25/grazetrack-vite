-- Run this once in the Supabase SQL Editor for the project used by the app.
-- It creates the RLS-protected farm data store and the conflict-safe sync RPC.

create table if not exists public.grazetrack_farm_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  fields jsonb not null default '[]'::jsonb,
  events jsonb not null default '[]'::jsonb,
  groups jsonb not null default '[]'::jsonb,
  milk_records jsonb not null default '[]'::jsonb,
  farm jsonb,
  updated_at timestamptz not null default now(),
  constraint grazetrack_fields_array check (jsonb_typeof(fields) = 'array'),
  constraint grazetrack_events_array check (jsonb_typeof(events) = 'array'),
  constraint grazetrack_groups_array check (jsonb_typeof(groups) = 'array'),
  constraint grazetrack_milk_records_array check (jsonb_typeof(milk_records) = 'array'),
  constraint grazetrack_farm_object check (farm is null or jsonb_typeof(farm) = 'object')
);

alter table public.grazetrack_farm_data enable row level security;

drop policy if exists "Users can read their own GrazingTrack data" on public.grazetrack_farm_data;
create policy "Users can read their own GrazingTrack data"
  on public.grazetrack_farm_data for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own GrazingTrack data" on public.grazetrack_farm_data;
create policy "Users can insert their own GrazingTrack data"
  on public.grazetrack_farm_data for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own GrazingTrack data" on public.grazetrack_farm_data;
create policy "Users can update their own GrazingTrack data"
  on public.grazetrack_farm_data for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.grazetrack_farm_data to authenticated;
revoke all on public.grazetrack_farm_data from anon;

create or replace function public.save_grazetrack_farm_data(
  p_fields jsonb,
  p_events jsonb,
  p_groups jsonb,
  p_milk_records jsonb,
  p_farm jsonb,
  p_expected_updated_at timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  saved_row public.grazetrack_farm_data%rowtype;
  inserted_row boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to save farm data.';
  end if;
  if jsonb_typeof(p_fields) is distinct from 'array'
    or jsonb_typeof(p_events) is distinct from 'array'
    or jsonb_typeof(p_groups) is distinct from 'array'
    or jsonb_typeof(p_milk_records) is distinct from 'array'
    or (p_farm is not null and jsonb_typeof(p_farm) is distinct from 'object') then
    raise exception 'Invalid farm data payload.';
  end if;
  if jsonb_array_length(p_fields) > 2000
    or jsonb_array_length(p_events) > 20000
    or jsonb_array_length(p_groups) > 1000
    or jsonb_array_length(p_milk_records) > 20000 then
    raise exception 'Farm data exceeds the supported record limits.';
  end if;

  insert into public.grazetrack_farm_data (user_id)
  values ((select auth.uid()))
  on conflict (user_id) do nothing
  returning true into inserted_row;

  select * into saved_row
  from public.grazetrack_farm_data
  where user_id = (select auth.uid())
  for update;

  if not coalesce(inserted_row, false)
    and p_expected_updated_at is distinct from saved_row.updated_at then
    return jsonb_build_object('conflict', true);
  end if;

  update public.grazetrack_farm_data
  set fields = p_fields,
      events = p_events,
      groups = p_groups,
      milk_records = p_milk_records,
      farm = p_farm,
      updated_at = now()
  where user_id = (select auth.uid())
  returning * into saved_row;

  return jsonb_build_object(
    'conflict', false,
    'farm_data', to_jsonb(saved_row) - 'user_id'
  );
end;
$function$;

revoke all on function public.save_grazetrack_farm_data(jsonb, jsonb, jsonb, jsonb, jsonb, timestamptz) from public, anon;
grant execute on function public.save_grazetrack_farm_data(jsonb, jsonb, jsonb, jsonb, jsonb, timestamptz) to authenticated;

-- Preserve old Django-backed farm records when auth.users and the legacy
-- Django tables are still in this same Supabase project.
do $migration$
begin
  if to_regclass('public.farmdata_farmdata') is not null
    and to_regclass('public.auth_user') is not null then
    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'farmdata_farmdata'
        and column_name = 'milk_records'
    ) then
      execute $copy$
        insert into public.grazetrack_farm_data
          (user_id, fields, events, groups, milk_records, farm, updated_at)
        select
          supabase_user.id,
          coalesce(legacy_data.fields, '[]'::jsonb),
          coalesce(legacy_data.events, '[]'::jsonb),
          coalesce(legacy_data.groups, '[]'::jsonb),
          coalesce(legacy_data.milk_records, '[]'::jsonb),
          legacy_data.farm,
          coalesce(legacy_data.updated_at, now())
        from public.farmdata_farmdata as legacy_data
        join public.auth_user as django_user on django_user.id = legacy_data.user_id
        join auth.users as supabase_user on lower(supabase_user.email) = lower(django_user.email)
        on conflict (user_id) do nothing
      $copy$;
    else
      execute $copy$
        insert into public.grazetrack_farm_data
          (user_id, fields, events, groups, milk_records, farm, updated_at)
        select
          supabase_user.id,
          coalesce(legacy_data.fields, '[]'::jsonb),
          coalesce(legacy_data.events, '[]'::jsonb),
          coalesce(legacy_data.groups, '[]'::jsonb),
          '[]'::jsonb,
          legacy_data.farm,
          coalesce(legacy_data.updated_at, now())
        from public.farmdata_farmdata as legacy_data
        join public.auth_user as django_user on django_user.id = legacy_data.user_id
        join auth.users as supabase_user on lower(supabase_user.email) = lower(django_user.email)
        on conflict (user_id) do nothing
      $copy$;
    end if;
  end if;
end;
$migration$;
