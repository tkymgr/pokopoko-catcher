import test from 'node:test';
import assert from 'node:assert/strict';
import {ADDED_KINDS} from '../src/game/catalog.ts';
import {GRIP} from '../src/game/grip.ts';
import {gripTrial} from '../scripts/grip-trials.ts';

test('all four approved additions can be lifted by actual contact and pass through the chute',()=>{
  for(const kind of ADDED_KINDS) {
    const result=gripTrial(GRIP.weakForce,1,kind,60,0,GRIP.liftForce,GRIP.closeForce,true);
    assert.equal(result.carried,true,kind);
    assert.equal(result.outcome,'catch',kind);
    assert.equal(result.remaining,0,kind);
    assert.equal(result.finite,true,kind);
  }
});
