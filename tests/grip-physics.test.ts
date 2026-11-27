import test from 'node:test';
import assert from 'node:assert/strict';
import {gripTrial} from '../scripts/grip-trials.ts';
import {GRIP} from '../src/game/grip.ts';

test('weak holds usually slip during real transport while strong holds carry centered prizes at 30/60/120Hz',()=>{
  for(const fps of [30,60,120]) {
    const weak=[],strong=[];
    for(const kind of ['rabbit','bear','sheep','dragon'] as const) {
      weak.push(gripTrial(GRIP.weakForce,1,kind,fps));
      strong.push(gripTrial(GRIP.weakForce,1,kind,fps,0,GRIP.liftForce,GRIP.closeForce,true));
    }
    const slips=weak.filter(p=>p.carried&&p.outcome==='slip').length;
    const wins=strong.filter(p=>p.outcome==='catch').length;
    assert.ok(slips>=3,`${fps}Hz: weak arms should lift then lose most of these centered holds`);
    assert.ok(wins>=3,`${fps}Hz: strong arms should carry most of these centered holds`);
    assert.ok(weak.every(p=>p.remaining===Number(p.outcome!=='catch')&&p.finite));
  }
});

test('even a strong grip misses a badly aimed physical grab',()=>{
  const result=gripTrial(GRIP.weakForce,1,'bear',60,180,GRIP.liftForce,GRIP.closeForce,true);
  assert.notEqual(result.outcome,'catch');
  assert.equal(result.remaining,1);
  assert.equal(result.finite,true);
});
