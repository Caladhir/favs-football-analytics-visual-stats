import {writeFile} from 'node:fs/promises'
import {preview,results} from '../src/sport/batch.js'
const [, ,from,to=from,filter='']=process.argv
const day=86400000
const today=new Date().toISOString().slice(0,10)
const iso=n=>new Date(n).toISOString().slice(0,10)
const start=Date.parse(from),end=Date.parse(to)
if (![start,end].every(Number.isFinite)||iso(start)!==from||iso(end)!==to||start>end||to>=today||end-start>=31*day)
  throw Error('npm run history -- YYYY-MM-DD YYYY-MM-DD [liga] • 1–31 završenih UTC dana')
const rows=[]
for(let d=start;d<=end;d+=day) {
  const date=iso(d)
  const response=await fetch('https://www.sofascore.com/api/v1/sport/football/scheduled-events/'+date,
    {signal:AbortSignal.timeout(30000)})
  if(!response.ok) throw Error(date+' HTTP '+response.status+' • nema upisa. Koristi ovlašteni JSON izvoz.')
  const {events}=await response.json()
  if(!Array.isArray(events)||!events.length) throw Error(date+' • nema rasporeda')
  const selected=results(events,new Date().toISOString()).filter(r=>r.start_time.startsWith(date)
    && (!filter || r.competition?.toLowerCase()===filter.toLowerCase()))
  console.log(date,selected.length)
  rows.push(...selected)
  if(d<end) await new Promise(resolve=>setTimeout(resolve,1500))
}
const packet={schema:'sport.favs.v1',percentage_units:'0-100',exported_at:new Date().toISOString(),rows}
const report=preview([packet])
if(!report.finished) throw Error('Nema valjanih završenih susreta.')
const file='Sport_FAVS_'+from+'_'+to+'_'+Date.now()+'.json'
await writeFile(file,JSON.stringify({...packet,rows:report.rows}),{flag:'wx'})
console.log(file,report.finished,'FT • preskočeno',report.skipped,'• bez upisa u bazu')
