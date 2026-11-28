import {TOYS} from '../src/game/catalog.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPileLayout} from '../src/physics/pile-layout.ts';
import {CABINET} from '../src/physics/contracts.ts';
import {PRIZE_ART,visibleBounds} from '../src/physics/prize-shapes.ts';

test('new pile seeds vary species order, positions and orientations while preserving one of all eight characters',()=>{
  const layouts=Array.from({length:100},(_,seed)=>createPileLayout(undefined,seed));
  assert.equal(new Set(layouts.map(p=>JSON.stringify(p))).size,100);
  assert.ok(new Set(layouts.map(p=>p.map(t=>t.kind).join(','))).size>30);
  for(const layout of layouts) {
    assert.equal(layout.length,8);
    for(const {kind} of TOYS)assert.equal(layout.filter(p=>p.kind===kind).length,1);
    for(const p of layout) {
      const b=visibleBounds(p,PRIZE_ART[p.kind],p.kind);
      assert.ok(b.left>-7&&b.right<CABINET.holeLeft-.4);
      assert.ok(b.bottom>=0&&b.top<=3.3);
    }
  }
  assert.deepEqual(createPileLayout(undefined,42),createPileLayout(undefined,42),'a seed reproduces a placement for debugging');
});
