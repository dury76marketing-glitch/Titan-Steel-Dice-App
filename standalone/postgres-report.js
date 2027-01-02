import {day,shift,rangeFor,ZONE,LIVE_MS} from "../src/analytics/model.js";
const wall=new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const diff=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const bump=(obj,key,count=1)=>{obj[key]=(obj[key]||0)+count;};
const emptyDay=()=>({visits:0,users:0,new:null,starts:0,completed:0,peak:0});
async function bounds(db,a,b,cutoff,now){
 const r=(await db.query(`SELECT (extract(epoch from ($1::date::timestamp AT TIME ZONE 'Europe/Amsterdam'))*1000)::bigint AS start,
 (extract(epoch from (CASE WHEN $3::text IS NULL THEN ($2::date+1)::timestamp ELSE ($2::date::text||' '||$3)::timestamp + interval '1 second' END AT TIME ZONE 'Europe/Amsterdam'))*1000)::bigint-1 AS finish`,[a,b,cutoff])).rows[0];
 return [Number(r.start),Math.min(now,Number(r.finish))];
}
const sql=`
WITH subset AS MATERIALIZED(SELECT *,d::text AS day,to_char(d,'YYYY-MM') AS m FROM ts_views_visitor_days WHERE first_at BETWEEN $1 AND $2),
 firsts AS (SELECT DISTINCT ON(visitor) visitor,lang,device,browser,os,country FROM subset ORDER BY visitor,first_at,first_id),
 visits AS (SELECT s.*,to_timestamp(s.first_at/1000.0) AT TIME ZONE 'Europe/Amsterdam' AS stamp,coalesce(CASE WHEN s.last_at<=$2 THEN s.last_at ELSE (SELECT max(e.at) FROM ts_views_events e WHERE e.visitor=s.visitor AND e.session=s.session AND e.at BETWEEN $1 AND $2) END,s.first_at) AS period_last FROM ts_views_sessions s WHERE s.first_at BETWEEN $1 AND $2),
 starts AS (SELECT * FROM ts_views_battles WHERE start_at BETWEEN $1 AND $2),
 ends AS (SELECT * FROM ts_views_battles WHERE complete_at BETWEEN $1 AND $2),
 seen_daily AS (SELECT day AS d,count(*)::int AS users FROM subset GROUP BY day),
 peak_buckets AS (SELECT (to_timestamp(bucket*300.0) AT TIME ZONE 'Europe/Amsterdam')::date::text AS d,bucket,count(*)::int AS peak FROM ts_views_presence_buckets WHERE first_at BETWEEN $1 AND $2 GROUP BY d,bucket),
 peak_daily AS (SELECT d,max(peak)::int AS peak FROM peak_buckets GROUP BY d),
 visit_daily AS (SELECT stamp::date::text AS d,count(*)::int AS visits FROM visits GROUP BY d),
 starts_daily AS (SELECT (to_timestamp(start_at/1000.0) AT TIME ZONE 'Europe/Amsterdam')::date::text AS d,count(*)::int AS starts FROM starts GROUP BY d),
 ends_daily AS (SELECT (to_timestamp(complete_at/1000.0) AT TIME ZONE 'Europe/Amsterdam')::date::text AS d,count(*)::int AS completed FROM ends GROUP BY d),
 all_days AS (SELECT d FROM seen_daily UNION SELECT d FROM visit_daily UNION SELECT d FROM starts_daily UNION SELECT d FROM ends_daily),
 daily AS (SELECT d,coalesce(users,0) AS users,coalesce(visits,0) AS visits,coalesce(starts,0) AS starts,coalesce(completed,0) AS completed,coalesce(peak,0) AS peak FROM all_days LEFT JOIN seen_daily USING(d) LEFT JOIN visit_daily USING(d) LEFT JOIN starts_daily USING(d) LEFT JOIN ends_daily USING(d) LEFT JOIN peak_daily USING(d)),
 month_users AS (SELECT m,count(DISTINCT visitor)::int AS users FROM subset GROUP BY m),
 hour_counts AS (SELECT extract(isodow from stamp)::int AS w,extract(hour from stamp)::int AS h,count(*)::int AS count FROM visits GROUP BY w,h),
 dimensions AS (SELECT k,v,count(*)::int AS count FROM firsts CROSS JOIN LATERAL (VALUES ('lang',lang),('device',device),('browser',browser),('os',os),('country',country)) a(k,v) GROUP BY k,v),
 battle_dimensions AS (SELECT k,v,count(*)::int AS count FROM starts CROSS JOIN LATERAL (SELECT 'mode' AS k,battle->>'mode' AS v UNION ALL SELECT 'tracker',battle->>'tracker' UNION ALL SELECT 'factions',jsonb_array_elements_text(battle->'factions') UNION ALL SELECT 'editions',jsonb_array_elements_text(battle->'editions')) a GROUP BY k,v),
 usages AS (SELECT CASE WHEN type LIKE 'atom%' THEN 'atom' ELSE 'learn' END AS k,type||CASE WHEN key='' THEN '' ELSE ':'||key END AS v,count(*)::int AS count FROM ts_views_events WHERE at BETWEEN $1 AND $2 AND (type LIKE 'atom%' OR type LIKE 'lesson%' OR type LIKE 'learn%' OR type='basics') GROUP BY k,v
 UNION ALL SELECT 'atom',CASE WHEN type='atom_question' THEN CASE WHEN key='build' OR key LIKE 'build-%' THEN 'construction questions' ELSE 'gameplay questions' END ELSE CASE WHEN key IN ('5','6','7','8') THEN 'construction page views' ELSE 'gameplay page views' END END AS v,count(*)::int FROM ts_views_events WHERE at BETWEEN $1 AND $2 AND type IN ('atom_question','atom_page') GROUP BY v)
SELECT (SELECT count(*) FROM firsts)::int AS users,(SELECT count(*) FROM visits)::int AS visits,(SELECT count(*) FROM starts)::int AS starts,(SELECT count(*) FROM ends)::int AS completed,
 (SELECT count(DISTINCT battle_key) FROM ts_views_events WHERE at BETWEEN $1 AND $2 AND type='battle_resume')::int AS resumed,
 (SELECT count(*) FROM starts s WHERE (s.complete_at IS NULL OR s.complete_at>$2) AND ((s.replaced_at IS NOT NULL AND s.replaced_at<=$2) OR coalesce(CASE WHEN s.last_at<=$2 THEN s.last_at ELSE (SELECT max(e.at) FROM ts_views_events e WHERE e.battle_key=s.battle_key AND e.at<=$2) END,s.start_at)<$2-86400000))::int AS abandoned,
 coalesce((SELECT sum(jsonb_array_length(battle->'editions')) FROM starts),0)::int AS participants,
 coalesce((SELECT round(avg(least(86400,(period_last-first_at)/1000.0))) FROM visits),0)::int AS "avgSessionSeconds",
 (SELECT round(avg((complete_at-start_at)/1000.0)) FROM ends WHERE start_at IS NOT NULL AND complete_at>=start_at)::int AS "avgBattleSeconds",
 coalesce((SELECT max(peak) FROM peak_daily),0)::int AS peak,
 coalesce((SELECT jsonb_agg(daily) FROM daily),'[]') AS daily,
 coalesce((SELECT jsonb_agg(month_users) FROM month_users),'[]') AS months,
 coalesce((SELECT jsonb_agg(hour_counts) FROM hour_counts),'[]') AS hours,
 coalesce((SELECT jsonb_agg(a) FROM (SELECT * FROM dimensions UNION ALL SELECT * FROM battle_dimensions UNION ALL SELECT * FROM usages) a),'[]') AS breakdown
`;
async function metrics(db,expenses,a,b,cutoff,now){
 const [start,end]=await bounds(db,a,b,cutoff,now);
 const r=(await db.query(sql,[start,end])).rows[0];
 const breakdown={lang:{},device:{},browser:{},os:{},country:{},factions:{},editions:{},mode:{},tracker:{},learn:{},atom:{},expense:{}};
 for(const x of r.breakdown)bump(breakdown[x.k],x.v,x.count);
 const daily={},monthly={},monthlyUsers={},monthlyBattleStarts={},monthlyBattleCompleted={},hours=Array(24).fill(0),heat=Array.from({length:7},()=>Array(24).fill(0));
 for(const x of r.daily){const {d,...v}=x;daily[d]={...v,new:null};const m=d.slice(0,7);bump(monthly,m,v.visits);bump(monthlyBattleStarts,m,v.starts);bump(monthlyBattleCompleted,m,v.completed);}
 for(const x of r.months)monthlyUsers[x.m]=x.users;
 for(const x of r.hours){hours[x.h]+=x.count;heat[x.w-1][x.h]+=x.count;}
 if(diff(a,b)<=3660)for(let d=a;d<=b&&d<=day(now);d=shift(d,1)){daily[d]??=emptyDay();const m=d.slice(0,7);monthly[m]??=0;monthlyUsers[m]??=0;monthlyBattleStarts[m]??=0;monthlyBattleCompleted[m]??=0;}
 let cents=0;for(const e of expenses)if(e.date>=a&&e.date<=b){cents+=e.cents;bump(breakdown.expense,e.category,e.cents);}
 return {...r,newVisitors:null,returning:null,cents,costPerVisit:r.visits?cents/r.visits:null,costPerUser:r.users?cents/r.users:null,costPerBattle:r.completed?cents/r.completed:null,breakdown,daily,monthly,monthlyUsers,monthlyBattleStarts,monthlyBattleCompleted,hours,heat,months:undefined};
}
export async function postgresReport(db,expenses,period,now,from,to){
 const first=(await db.query("SELECT at FROM ts_views_events ORDER BY at LIMIT 1")).rows[0]?.at;
 const firstDownload=(await db.query("SELECT min(d)::text AS d FROM ts_manual_downloads")).rows[0]?.d;
 const earliest=[day(now),firstDownload||day(now),...(first!=null?[day(Number(first))]:[]),...expenses.map(e=>e.date)].sort()[0];
 const range=rangeFor(period,now,from,to,earliest),partial=range.to===day(now)&&period!=="all",aligned=diff(range.from,range.to)===diff(range.prevFrom,range.prevTo);
 // On a transition day the same wall clock is not necessarily the same elapsed
 // interval. Count the current period chronologically, but withhold growth.
 const ordinary=async d=>{const [a,b]=await bounds(db,d,d,null,Infinity);return b-a+1===86400000;};
 const comparableClock=!partial||(aligned&&await ordinary(range.to)&&await ordinary(range.prevTo));
 const cutoff=partial&&comparableClock?wall.format(now):null;
 const current=await metrics(db,expenses,range.from,range.to,null,now);
 range.previousCutoff=cutoff;range.comparable=period!=="all"&&range.prevFrom>=earliest&&comparableClock;
 const previous=await metrics(db,expenses,range.prevFrom,range.prevTo,cutoff,now);
 const today=period==="today"?current:await metrics(db,expenses,day(now),day(now),null,now);
 const changes={};for(const k of ["users","visits","starts","completed","cents"])if(range.comparable&&(k==="cents"||first!=null&&day(Number(first))<=range.prevFrom))changes[k]={absolute:current[k]-previous[k],percent:previous[k]?(current[k]-previous[k])/previous[k]*100:null};
 const [dauStart]=await bounds(db,day(now),day(now),null,now),[wauStart]=await bounds(db,shift(day(now),-6),day(now),null,now),[mauStart]=await bounds(db,shift(day(now),-29),day(now),null,now);
 const live=(await db.query(`WITH active AS (SELECT * FROM ts_views_presence WHERE at >= $1),active_battles AS (SELECT b.* FROM ts_views_battles b WHERE b.complete_at IS NULL AND b.replaced_at IS NULL AND b.battle_key IN (SELECT battle_key FROM active)), countries AS (SELECT country,count(*)::int AS count FROM (SELECT DISTINCT ON(visitor) visitor,country FROM active ORDER BY visitor,at DESC) a GROUP BY country)
 SELECT (SELECT count(DISTINCT visitor) FROM active)::int AS visitors,(SELECT count(*) FROM active_battles)::int AS battles,coalesce((SELECT sum(jsonb_array_length(battle->'editions')) FROM active_battles),0)::int AS participants,(SELECT count(DISTINCT visitor) FROM ts_views_visitor_days WHERE first_at >= $2)::int AS dau,(SELECT count(DISTINCT visitor) FROM ts_views_visitor_days WHERE first_at >= $3)::int AS wau,(SELECT count(DISTINCT visitor) FROM ts_views_visitor_days WHERE first_at >= $4)::int AS mau,coalesce((SELECT jsonb_object_agg(country,count) FROM countries),'{}') AS countries`,[now-LIVE_MS,dauStart,wauStart,mauStart])).rows[0];
 const downloads=await db.query(`SELECT country,sum(downloads) AS n FROM ts_manual_downloads
   WHERE d BETWEEN $1::date AND $2::date GROUP BY country ORDER BY n DESC,country`,[range.from,range.to]);
 const manualDownloads=downloads.rows.map(row=>[row.country,Number(row.n)]);
 return {manualDownloads,range,current,previous,changes,today,live,retention:[],expenses:expenses.filter(e=>e.date>=range.from&&e.date<=range.to).map(({id,date,category,cents,note})=>({id,date,category,cents,note})),since:earliest,asOf:now};
}
