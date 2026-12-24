-- Supabase SQL Editor. Default is a trial. Review counts before changing the final ROLLBACK to COMMIT.
begin;
set local lock_timeout='3s';
set local timezone='UTC';
create schema if not exists favs_private;
create table if not exists favs_private.snapshots (
  event_id bigint not null, phase text not null, read_at timestamptz not null,
  payload jsonb not null, imported_at timestamptz not null default now(),
  primary key(event_id,phase,read_at)
);
alter table favs_private.snapshots enable row level security;
revoke all on favs_private.snapshots from public, anon, authenticated;
create temporary table batch on commit drop as
select (r->>'match_id')::bigint event_id,r->>'phase' phase,(r->>'read_at')::timestamptz read_at,r payload
from jsonb_array_elements(convert_from(decode('__DATA__','base64'),'UTF8')::jsonb) r;
lock table public.matches, favs_private.snapshots in share row exclusive mode;
do $check$
begin
 if exists(select from batch b join favs_private.snapshots s using(event_id,phase,read_at) where b.payload<>s.payload)
 then raise exception 'Conflicting snapshot. Review source files.'; end if;
 if exists(select from public.matches m join (select distinct event_id from batch) b
   on m.source='sofascore' and m.source_event_id::text=b.event_id::text group by b.event_id having count(*)>1)
 then raise exception 'Duplicate source IDs. Run audit first.'; end if;
end $check$;
insert into favs_private.snapshots(event_id,phase,read_at,payload)
select event_id,phase,read_at,payload from batch on conflict do nothing;
create temporary table ft on commit drop as
select distinct on(b.event_id) x.*
from batch b cross join lateral jsonb_populate_record(null::public.matches,jsonb_build_object(
 'source','sofascore','source_event_id',b.event_id,'home_team',b.payload->>'home_team',
 'away_team',b.payload->>'away_team','competition',b.payload->>'competition','start_time',b.payload->>'start_time',
 'home_score',b.payload->'score'->0,'away_score',b.payload->'score'->1)) x
where b.phase='ft' order by b.event_id,b.read_at desc;
-- Refuse mismatched teams, rescheduled games and changes to confirmed scores.
do $check$
begin
 if exists(select from ft f join public.matches m using(source,source_event_id)
   where m.home_team is distinct from f.home_team or m.away_team is distinct from f.away_team
   or m.start_time is distinct from f.start_time or
   (lower(m.status::text) in ('finished','ft','ended','full_time') and
     ((m.home_score is not null and m.home_score<>f.home_score) or
      (m.away_score is not null and m.away_score<>f.away_score))))
 then raise exception 'Team, kickoff or final score conflict. Inspect before import.'; end if;
end $check$;
create temporary table changes(action text) on commit drop;
with repaired as (
 update public.matches m set home_score=f.home_score,away_score=f.away_score,status='finished',
 status_type='finished',minute=null,updated_at=now() from ft f
 where m.source=f.source and m.source_event_id=f.source_event_id
 and (lower(m.status::text) in ('live','ht','halftime','inprogress','upcoming','scheduled','notstarted')
 or (lower(m.status::text) in ('finished','ft') and (m.home_score is null or m.away_score is null)))
 returning m.id
) insert into changes select 'repaired' from repaired;
with added as (
 insert into public.matches(source,source_event_id,home_team,away_team,competition,start_time,home_score,away_score,status,status_type,updated_at)
 select source,source_event_id,home_team,away_team,competition,start_time,home_score,away_score,'finished','finished',now()
 from ft f where not exists(select from public.matches m where m.source=f.source and m.source_event_id=f.source_event_id)
 returning id
) insert into changes select 'added' from added;
select (select count(*) from batch) snapshots_in_file,(select count(*) from ft) finished,
 count(*) filter(where action='added') added,count(*) filter(where action='repaired') repaired from changes;
rollback;
