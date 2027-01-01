-- IzKeser 1.2. Apply once to the NEW, isolated Supabase project.
-- No browser-supplied user id, score, clock, counters, or correct-answer flag is trusted.
begin;

create schema iz_private;
revoke all on schema iz_private from public, anon, authenticated;
-- Required only for private helper calls by public SECURITY INVOKER wrappers.
-- Do NOT add iz_private to the Supabase Data API's exposed schemas.
grant usage on schema iz_private to anon, authenticated;

create table iz_private.case_definitions (
  id text primary key,
  opens_on date, -- civil date UTC+05, null only for the always-available special
  suspect_ids text[] not null,
  evidence_ids text[] not null,
  answer_suspect text not null,
  answer_proof text[] not null,
  check ((id='bonus' and opens_on is null) or (id ~ '^c[0-9]{2}$' and opens_on is not null)),
  check (cardinality(suspect_ids) >= 2 and cardinality(evidence_ids) >= 2),
  check (answer_suspect = any(suspect_ids) and cardinality(answer_proof) >= 2 and answer_proof <@ evidence_ids)
);
create table iz_private.case_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  case_id text not null references iz_private.case_definitions(id),
  started_at timestamptz not null default clock_timestamp(),
  solved_at timestamptz,
  attempts integer not null default 0,
  wrong_attempts integer not null default 0,
  primary key(user_id,case_id),
  check (wrong_attempts >= 0 and attempts = wrong_attempts + (solved_at is not null)::integer),
  check (solved_at is null or solved_at >= started_at)
);
create index iz_progress_case_idx on iz_private.case_progress(case_id);
create table iz_private.submissions (
  user_id uuid not null,
  case_id text not null,
  request_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  suspect_id text not null,
  proof text[] not null,
  response jsonb not null,
  primary key(user_id,case_id,request_id),
  foreign key(user_id,case_id) references iz_private.case_progress(user_id,case_id) on delete cascade
);
create index iz_submission_window_idx on iz_private.submissions(user_id,case_id,created_at);
alter table iz_private.case_definitions enable row level security;
alter table iz_private.case_progress enable row level security;
alter table iz_private.submissions enable row level security;
revoke all on all tables in schema iz_private from public, anon, authenticated;

-- Generated from the shipped RU chapters 1–5 + the bonus; IDs/answer sets also
-- checked against KK. Keep the answer sets local to this private schema.
insert into iz_private.case_definitions(id,opens_on,suspect_ids,evidence_ids,answer_suspect,answer_proof) values
  ('c01', date '2026-12-31' + 0, array['c01-p1','c01-p2','c01-p3']::text[], array['c01-e1','c01-e2','c01-e3','c01-e4','c01-e5','c01-e6']::text[], 'c01-p3', array['c01-e1','c01-e3','c01-e4']::text[]),
  ('c02', date '2026-12-31' + 1, array['c02-p1','c02-p2','c02-p3']::text[], array['c02-e1','c02-e2','c02-e3','c02-e4','c02-e5','c02-e6']::text[], 'c02-p1', array['c02-e1','c02-e2','c02-e3']::text[]),
  ('c03', date '2026-12-31' + 2, array['c03-p1','c03-p2','c03-p3']::text[], array['c03-e1','c03-e2','c03-e3','c03-e4','c03-e5','c03-e6']::text[], 'c03-p2', array['c03-e1','c03-e2','c03-e3']::text[]),
  ('c04', date '2026-12-31' + 3, array['c04-p1','c04-p2','c04-p3']::text[], array['c04-e1','c04-e2','c04-e3','c04-e4','c04-e5','c04-e6']::text[], 'c04-p2', array['c04-e1','c04-e2','c04-e3']::text[]),
  ('c05', date '2026-12-31' + 4, array['c05-p1','c05-p2','c05-p3']::text[], array['c05-e1','c05-e2','c05-e3','c05-e4','c05-e5','c05-e6']::text[], 'c05-p3', array['c05-e1','c05-e2','c05-e3']::text[]),
  ('c06', date '2026-12-31' + 5, array['c06-p1','c06-p2','c06-p3','c06-p4']::text[], array['c06-e1','c06-e2','c06-e3','c06-e4','c06-e5','c06-e6']::text[], 'c06-p3', array['c06-e1','c06-e2','c06-e3']::text[]),
  ('c07', date '2026-12-31' + 6, array['c07-p1','c07-p2','c07-p3']::text[], array['c07-e1','c07-e2','c07-e3','c07-e4','c07-e5','c07-e6']::text[], 'c07-p3', array['c07-e1','c07-e2','c07-e3']::text[]),
  ('c08', date '2026-12-31' + 7, array['c08-p1','c08-p2','c08-p3']::text[], array['c08-e1','c08-e2','c08-e3','c08-e4','c08-e5','c08-e6']::text[], 'c08-p1', array['c08-e1','c08-e2','c08-e3']::text[]),
  ('c09', date '2026-12-31' + 8, array['c09-s1','c09-s2','c09-s3']::text[], array['c09-e1','c09-e2','c09-e3','c09-e4','c09-e5','c09-e6']::text[], 'c09-s2', array['c09-e1','c09-e2','c09-e3']::text[]),
  ('c10', date '2026-12-31' + 9, array['c10-s1','c10-s2','c10-s3']::text[], array['c10-e1','c10-e2','c10-e3','c10-e4','c10-e5','c10-e6']::text[], 'c10-s3', array['c10-e1','c10-e2','c10-e3']::text[]),
  ('c11', date '2026-12-31' + 10, array['c11-s1','c11-s2','c11-s3']::text[], array['c11-e1','c11-e2','c11-e3','c11-e4','c11-e5','c11-e6']::text[], 'c11-s2', array['c11-e1','c11-e2','c11-e4']::text[]),
  ('c12', date '2026-12-31' + 11, array['c12-s1','c12-s2','c12-s3']::text[], array['c12-e1','c12-e2','c12-e3','c12-e4','c12-e5','c12-e6']::text[], 'c12-s3', array['c12-e1','c12-e2','c12-e3']::text[]),
  ('c13', date '2026-12-31' + 12, array['c13-s1','c13-s2','c13-s3']::text[], array['c13-e1','c13-e2','c13-e3','c13-e4','c13-e5','c13-e6']::text[], 'c13-s2', array['c13-e1','c13-e2','c13-e3']::text[]),
  ('c14', date '2026-12-31' + 13, array['c14-s1','c14-s2','c14-s3']::text[], array['c14-e1','c14-e2','c14-e3','c14-e4','c14-e5','c14-e6']::text[], 'c14-s1', array['c14-e1','c14-e2']::text[]),
  ('c15', date '2026-12-31' + 14, array['c15-s1','c15-s2','c15-s3']::text[], array['c15-e1','c15-e2','c15-e3','c15-e4','c15-e5','c15-e6']::text[], 'c15-s2', array['c15-e1','c15-e2','c15-e3']::text[]),
  ('c16', date '2026-12-31' + 15, array['c16-s1','c16-s2','c16-s3']::text[], array['c16-e1','c16-e2','c16-e3','c16-e4','c16-e5','c16-e6']::text[], 'c16-s1', array['c16-e1','c16-e2','c16-e3']::text[]),
  ('c17', date '2026-12-31' + 16, array['c17-a','c17-b','c17-c']::text[], array['c17-1','c17-2','c17-3','c17-4','c17-5','c17-6']::text[], 'c17-c', array['c17-2','c17-3']::text[]),
  ('c18', date '2026-12-31' + 17, array['c18-a','c18-b','c18-c']::text[], array['c18-1','c18-2','c18-3','c18-4','c18-5','c18-6']::text[], 'c18-b', array['c18-2','c18-3']::text[]),
  ('c19', date '2026-12-31' + 18, array['c19-a','c19-b','c19-c']::text[], array['c19-1','c19-2','c19-3','c19-4','c19-5','c19-6']::text[], 'c19-a', array['c19-2','c19-3']::text[]),
  ('c20', date '2026-12-31' + 19, array['c20-a','c20-b','c20-c']::text[], array['c20-1','c20-2','c20-3','c20-4','c20-5','c20-6']::text[], 'c20-c', array['c20-2','c20-3']::text[]),
  ('c21', date '2026-12-31' + 20, array['c21-a','c21-b','c21-c']::text[], array['c21-1','c21-2','c21-3','c21-4','c21-5','c21-6']::text[], 'c21-c', array['c21-1','c21-2']::text[]),
  ('c22', date '2026-12-31' + 21, array['c22-a','c22-b','c22-c']::text[], array['c22-1','c22-2','c22-3','c22-4','c22-5','c22-6']::text[], 'c22-b', array['c22-1','c22-2']::text[]),
  ('c23', date '2026-12-31' + 22, array['c23-a','c23-b','c23-c']::text[], array['c23-1','c23-2','c23-3','c23-4','c23-5','c23-6']::text[], 'c23-a', array['c23-1','c23-2']::text[]),
  ('c24', date '2026-12-31' + 23, array['c24-a','c24-b','c24-c','c24-d']::text[], array['c24-1','c24-2','c24-3','c24-4','c24-5','c24-6']::text[], 'c24-b', array['c24-1','c24-2','c24-3']::text[]),
  ('c25', date '2026-12-31' + 24, array['c25-p1','c25-p2','c25-p3']::text[], array['c25-e1','c25-e2','c25-e3','c25-e4','c25-e5','c25-e6']::text[], 'c25-p2', array['c25-e1','c25-e3','c25-e5']::text[]),
  ('c26', date '2026-12-31' + 25, array['c26-p1','c26-p2','c26-p3']::text[], array['c26-e1','c26-e2','c26-e3','c26-e4','c26-e5','c26-e6']::text[], 'c26-p3', array['c26-e2','c26-e4','c26-e6']::text[]),
  ('c27', date '2026-12-31' + 26, array['c27-p1','c27-p2','c27-p3']::text[], array['c27-e1','c27-e2','c27-e3','c27-e4','c27-e5','c27-e6']::text[], 'c27-p1', array['c27-e1','c27-e3','c27-e6']::text[]),
  ('c28', date '2026-12-31' + 27, array['c28-p1','c28-p2','c28-p3']::text[], array['c28-e1','c28-e2','c28-e3','c28-e4','c28-e5','c28-e6']::text[], 'c28-p3', array['c28-e2','c28-e3','c28-e5']::text[]),
  ('c29', date '2026-12-31' + 28, array['c29-p1','c29-p2','c29-p3']::text[], array['c29-e1','c29-e2','c29-e3','c29-e4','c29-e5','c29-e6']::text[], 'c29-p2', array['c29-e1','c29-e4','c29-e6']::text[]),
  ('c30', date '2026-12-31' + 29, array['c30-p1','c30-p2','c30-p3']::text[], array['c30-e1','c30-e2','c30-e3','c30-e4','c30-e5','c30-e6']::text[], 'c30-p1', array['c30-e2','c30-e4','c30-e5']::text[]),
  ('c31', date '2026-12-31' + 30, array['c31-p1','c31-p2','c31-p3']::text[], array['c31-e1','c31-e2','c31-e3','c31-e4','c31-e5','c31-e6']::text[], 'c31-p3', array['c31-e1','c31-e3','c31-e6']::text[]),
  ('c32', date '2026-12-31' + 31, array['c32-p1','c32-p2','c32-p3']::text[], array['c32-e1','c32-e2','c32-e3','c32-e4','c32-e5','c32-e6']::text[], 'c32-p2', array['c32-e2','c32-e4','c32-e5']::text[]),
  ('c33', date '2026-12-31' + 32, array['c33-s1','c33-s2','c33-s3']::text[], array['c33-e1','c33-e2','c33-e3','c33-e4','c33-e5','c33-e6']::text[], 'c33-s2', array['c33-e2','c33-e5']::text[]),
  ('c34', date '2026-12-31' + 33, array['c34-s1','c34-s2','c34-s3']::text[], array['c34-e1','c34-e2','c34-e3','c34-e4','c34-e5','c34-e6']::text[], 'c34-s3', array['c34-e1','c34-e3','c34-e6']::text[]),
  ('c35', date '2026-12-31' + 34, array['c35-s1','c35-s2','c35-s3']::text[], array['c35-e1','c35-e2','c35-e3','c35-e4','c35-e5','c35-e6']::text[], 'c35-s1', array['c35-e2','c35-e4']::text[]),
  ('c36', date '2026-12-31' + 35, array['c36-s1','c36-s2','c36-s3']::text[], array['c36-e1','c36-e2','c36-e3','c36-e4','c36-e5','c36-e6']::text[], 'c36-s2', array['c36-e3','c36-e5']::text[]),
  ('c37', date '2026-12-31' + 36, array['c37-s1','c37-s2','c37-s3']::text[], array['c37-e1','c37-e2','c37-e3','c37-e4','c37-e5','c37-e6']::text[], 'c37-s3', array['c37-e2','c37-e6']::text[]),
  ('c38', date '2026-12-31' + 37, array['c38-s1','c38-s2','c38-s3']::text[], array['c38-e1','c38-e2','c38-e3','c38-e4','c38-e5','c38-e6']::text[], 'c38-s1', array['c38-e2','c38-e4']::text[]),
  ('c39', date '2026-12-31' + 38, array['c39-s1','c39-s2','c39-s3']::text[], array['c39-e1','c39-e2','c39-e3','c39-e4','c39-e5','c39-e6']::text[], 'c39-s2', array['c39-e3','c39-e4','c39-e6']::text[]),
  ('c40', date '2026-12-31' + 39, array['c40-s1','c40-s2','c40-s3']::text[], array['c40-e1','c40-e2','c40-e3','c40-e4','c40-e5','c40-e6']::text[], 'c40-s3', array['c40-e1','c40-e5']::text[]),
  ('bonus', null, array['b-p1','b-p2','b-p3']::text[], array['b-e1','b-e2','b-e3','b-e4','b-e5','b-e6']::text[], 'b-p2', array['b-e1','b-e2','b-e3']::text[]);

create function iz_private.active_case(p_id text)
returns iz_private.case_definitions language plpgsql stable security invoker set search_path='' as $$
declare d iz_private.case_definitions;
begin
  select * into d from iz_private.case_definitions
   where id=p_id and (opens_on is null or opens_on <= ((statement_timestamp() at time zone 'UTC') + interval '5 hours')::date);
  if not found then raise exception using errcode='22023', message='case_unavailable'; end if;
  return d;
end $$;

create function iz_private.member_id()
returns uuid language plpgsql stable security invoker set search_path='' as $$
declare u uuid := auth.uid();
begin
  if u is null or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then
    raise exception using errcode='42501', message='account_required';
  end if;
  return u;
end $$;

create function iz_private.progress_json(p iz_private.case_progress) returns jsonb
language sql immutable security invoker set search_path='' as $$
  select jsonb_build_object('case_id',p.case_id,'started_at',p.started_at,'solved_at',p.solved_at,
    'attempts',p.attempts,'wrong_attempts',p.wrong_attempts)
$$;
-- Timezone representation for timestamptz (UTC in normal Supabase/PostgREST).
alter function iz_private.progress_json(iz_private.case_progress) stable set timezone='UTC';

create function iz_private.stats_impl(p_case_id text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d iz_private.case_definitions;
begin
  d := iz_private.active_case(p_case_id);
  return (select jsonb_build_object(
    'started',n, 'solved',s, 'unfinished',n-s, 'failed',f, 'attempts',a,
    'solveRate',coalesce(round(100.0 * s / nullif(n,0),1),0))
    from (select count(*) n, count(solved_at) s,
      count(*) filter (where solved_at is null and wrong_attempts>0) f,
      coalesce(sum(attempts),0) a
      from iz_private.case_progress where case_id=d.id) q);
end $$;

create function iz_private.start_impl(p_case_id text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare u uuid := iz_private.member_id(); d iz_private.case_definitions; p iz_private.case_progress;
begin
  d := iz_private.active_case(p_case_id);
  insert into iz_private.case_progress(user_id,case_id) values(u,d.id)
    on conflict(user_id,case_id) do nothing;
  select * into strict p from iz_private.case_progress where user_id=u and case_id=d.id;
  return iz_private.progress_json(p);
end $$;

create function iz_private.submit_impl(p_case_id text,p_suspect_id text,p_evidence_ids text[],p_attempt_id uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare u uuid := iz_private.member_id(); d iz_private.case_definitions; p iz_private.case_progress;
  seen iz_private.submissions; norm text[]; n_distinct integer; is_right boolean;
  ts timestamptz; n_min integer; n_day integer; result jsonb;
begin
  d := iz_private.active_case(p_case_id);
  if p_attempt_id is null or p_suspect_id is null or not (p_suspect_id=any(d.suspect_ids))
    or p_evidence_ids is null or coalesce(array_ndims(p_evidence_ids),0)<>1
    or cardinality(p_evidence_ids)<>cardinality(d.answer_proof) then
    raise exception using errcode='22023', message='invalid_submission';
  end if;
  if array_position(p_evidence_ids,null::text) is not null or not (p_evidence_ids <@ d.evidence_ids) then
    raise exception using errcode='22023', message='invalid_evidence';
  end if;
  select array_agg(x order by x),count(distinct x) into norm,n_distinct from unnest(p_evidence_ids) as x;
  if n_distinct<>cardinality(p_evidence_ids) then
    raise exception using errcode='22023', message='duplicate_evidence';
  end if;

  -- A row lock serializes two devices/submissions for this (user,case). Taking
  -- the lock before the retry/rate checks makes duplicate clicks count once.
  select * into p from iz_private.case_progress where user_id=u and case_id=d.id for update;
  if not found then raise exception using errcode='22023', message='start_case_first'; end if;
  select * into seen from iz_private.submissions where user_id=u and case_id=d.id and request_id=p_attempt_id;
  if found then
    if seen.suspect_id<>p_suspect_id or seen.proof<>norm then
      raise exception using errcode='22023', message='attempt_id_reused';
    end if;
    return seen.response;
  end if;
  is_right := d.answer_suspect=p_suspect_id and d.answer_proof <@ norm and norm <@ d.answer_proof;
  if p.solved_at is not null then
    -- No more counted attempts after a solve. No extra rows even if spammed.
    return jsonb_build_object('correct',is_right,'attempts',p.attempts,'solved',true);
  end if;
  ts := clock_timestamp();
  select count(*) filter (where created_at >= ts - interval '1 minute'), count(*)
    into n_min,n_day from iz_private.submissions where user_id=u and case_id=d.id and created_at >= ts - interval '24 hours';
  if n_min>=15 or n_day>=100 then raise exception using errcode='P0001', message='attempt_rate_limited'; end if;
  update iz_private.case_progress set attempts=attempts+1, wrong_attempts=wrong_attempts+((not is_right)::integer),
    solved_at=case when is_right then ts else null end
    where user_id=u and case_id=d.id returning * into strict p;
  result := jsonb_build_object('correct',is_right,'attempts',p.attempts,'solved',p.solved_at is not null);
  insert into iz_private.submissions(user_id,case_id,request_id,created_at,suspect_id,proof,response)
    values (u,d.id,p_attempt_id,ts,p_suspect_id,norm,result);
  return result;
end $$;

create function iz_private.mine_impl() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := iz_private.member_id();
begin
  return (select coalesce(jsonb_agg(iz_private.progress_json(p) order by started_at,case_id),'[]'::jsonb)
    from iz_private.case_progress p where p.user_id=u);
end $$;

create function public.case_stats(p_case_id text) returns jsonb
language sql stable security invoker set search_path='' as $$ select iz_private.stats_impl(p_case_id) $$;
create function public.case_start(p_case_id text) returns jsonb
language sql volatile security invoker set search_path='' as $$ select iz_private.start_impl(p_case_id) $$;
create function public.case_submit(p_case_id text,p_suspect_id text,p_evidence_ids text[],p_attempt_id uuid) returns jsonb
language sql volatile security invoker set search_path='' as $$ select iz_private.submit_impl(p_case_id,p_suspect_id,p_evidence_ids,p_attempt_id) $$;
create function public.my_case_progress() returns jsonb
language sql stable security invoker set search_path='' as $$ select iz_private.mine_impl() $$;

-- PostgreSQL grants function EXECUTE to PUBLIC by default. Strip defaults and
-- explicit role grants together, within the same transaction as creation.
revoke all on all functions in schema iz_private from public,anon,authenticated;
revoke all on function public.case_stats(text),public.case_start(text),
  public.case_submit(text,text,text[],uuid),public.my_case_progress() from public,anon,authenticated;
grant execute on function public.case_stats(text),iz_private.stats_impl(text) to anon,authenticated;
grant execute on function public.case_start(text),iz_private.start_impl(text),
  public.case_submit(text,text,text[],uuid),iz_private.submit_impl(text,text,text[],uuid),
  public.my_case_progress(),iz_private.mine_impl() to authenticated;
notify pgrst,'reload schema';
commit;
