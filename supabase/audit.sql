-- Read only. Run in Supabase SQL Editor.
select column_name,data_type,is_nullable,column_default from information_schema.columns
where table_schema='public' and table_name='matches' order by ordinal_position;
select indexname,indexdef from pg_indexes where schemaname='public' and tablename='matches';
select tablename,rowsecurity from pg_tables where schemaname='public' and tablename in ('matches','match_events','match_stats','players','teams');
select source,status,count(*) as total,
 count(*) filter(where source_event_id is null) as no_provider_id,
 count(*) filter(where lower(status::text) in ('live','ht','inprogress','halftime') and start_time<now()-interval '3 hours') as check_stale,
 count(*) filter(where lower(status::text) in ('finished','ft') and (home_score is null or away_score is null)) as missing_score
from public.matches group by source,status order by total desc;
select source,source_event_id,count(*) as copies from public.matches
where source_event_id is not null group by source,source_event_id having count(*)>1 order by copies desc limit 100;
