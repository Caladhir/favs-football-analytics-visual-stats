import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preview,results} from '../src/sport/batch.js'
const e={id:123,status:{type:'finished',code:100},homeTeam:{name:'A'},awayTeam:{name:'B'},homeScore:{current:0},awayScore:{current:0},startTimestamp:1700000000}
const [ft]=results([e],'2024-01-01T00:00:00Z')
const pre={...ft,phase:'pre',score:null,normal_score:null,read_at:'2023-01-01T00:00:00Z',sport:{w:[20,60,20]}}
const check=(...rows)=>preview([{schema:'sport.favs.v1',percentage_units:'0-100',rows}])
test('no live results',()=>assert.equal(results([{...e,status:{type:'live'}}]).length,0))
test('zero score and replay',()=>assert.equal(check(ft,ft).rows.length,1))
test('missing score is not a draw',()=>assert.equal(check({...ft,score:[null,0]}).finished,0))
test('conflicting results',()=>assert.throws(()=>check(ft,{...ft,score:[1,0]})))
test('do not use post-kickoff predictions',()=>assert.equal(check(ft,{...pre,read_at:ft.start_time}).evaluated,0))
test('regulation score required',()=>assert.equal(check({...ft,normal_score:null},pre).evaluated,0))
test('earliest forecast only',()=>assert.ok(Math.abs(check(ft,{...pre,read_at:'2023-02-01T00:00:00Z',sport:{w:[100,0,0]}},pre).brier-.24)<1e-8))
test('bad packet',()=>assert.throws(()=>preview([{}])))
test('team mismatch',()=>assert.equal(check(ft,{...pre,home_team:'C'}).evaluated,0))

import { hasScore, reconcileSingle } from '../src/utils/reconcileScore.js'
test('unknown scores cannot count as a draw', () => {
  assert.equal(hasScore({home_score:null, away_score:null}), false)
  assert.equal(hasScore({home_score:0, away_score:0}), true)
  assert.equal(reconcileSingle({home_score:null, away_score:null}, []).display_home_score, null)
})
