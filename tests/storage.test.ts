import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress } from '../src/game/game.ts';
import { BACKUP_KEY, SAVE_KEY, exportProgress, importProgress, loadProgress, saveProgress } from '../src/game/storage.ts';
import type { StorageLike } from '../src/game/types.ts';

class MemoryStorage implements StorageLike {
  readonly entries = new Map<string, string>();
  writes = 0;
  getItem(key: string) { return this.entries.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; this.entries.set(key, value); }
  removeItem(key: string) { this.entries.delete(key); }
}

function collected() {
  const progress = createProgress();
  progress.collection.rabbit = 2;
  progress.collection.dragon = 1;
  progress.attempts = 7; progress.grabs = 5; progress.catches = 3; progress.slips = 2;
  progress.lastAttemptSlipped = true;
  progress.settings = { sound: false, assist: true };
  return progress;
}

test('fresh storage remains untouched until explicitly saved and progress survives reload', () => {
  const storage = new MemoryStorage();
  assert.equal(loadProgress(storage).status, 'fresh');
  assert.equal(storage.writes, 0);
  const progress = collected();
  assert.equal(saveProgress(progress, storage), true);
  const writes = storage.writes;
  const loaded = loadProgress(storage);
  assert.equal(loaded.status, 'loaded');
  assert.deepEqual(loaded.progress, progress);
  assert.equal(storage.writes, writes);
  loaded.progress.collection.rabbit = 20;
  assert.equal(progress.collection.rabbit, 2);
  assert.equal(loadProgress(storage).progress.collection.rabbit, 2);
});

test('a corrupt main slot recovers the last valid backup without overwriting either slot', () => {
  const storage = new MemoryStorage();
  const first = collected();
  saveProgress(first, storage);
  const later = { ...first, settings: { ...first.settings, assist: false } };
  saveProgress(later, storage);
  storage.entries.set(SAVE_KEY, '{bad');
  const writes = storage.writes;
  const loaded = loadProgress(storage);
  assert.equal(loaded.status, 'loaded');
  assert.equal(loaded.recovered, true);
  assert.deepEqual(loaded.progress, first);
  assert.equal(storage.entries.get(SAVE_KEY), '{bad');
  assert.equal(storage.writes, writes);
});

test('invalid or empty saves are distinct from a new account and preserved unchanged', () => {
  for (const broken of ['', '{}', '{bad', JSON.stringify({ version: 20 })]) {
    const storage = new MemoryStorage();
    storage.entries.set(SAVE_KEY, broken);
    const loaded = loadProgress(storage);
    assert.equal(loaded.status, 'invalid');
    assert.ok(loaded.error);
    assert.equal(storage.entries.get(SAVE_KEY), broken);
    assert.equal(storage.writes, 0);
  }
});

test('read and write errors are surfaced without claiming persistence', () => {
  const unavailable: StorageLike = {
    getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() {},
  };
  assert.equal(loadProgress(unavailable).status, 'unavailable');
  assert.equal(saveProgress(collected(), unavailable), false);
  const quota: StorageLike = { getItem() { return null; }, setItem() { throw new Error('quota'); }, removeItem() {} };
  assert.equal(saveProgress(collected(), quota), false);
});

test('export/import checks integrity, restores all settings and does not include transient game state', () => {
  const original = collected();
  const text = exportProgress(original);
  assert.deepEqual(importProgress(text), original);
  assert.ok(!text.includes('claw'));
  assert.ok(!text.includes('fallVelocity'));
  assert.throws(() => importProgress(text.replace('"rabbit": 2', '"rabbit": 3')));
  assert.throws(() => importProgress('x'.repeat(30001)));
});

test('invalid balances/settings cannot be saved and bad primary data never replaces a good backup', () => {
  const storage = new MemoryStorage();
  const progress = collected();
  assert.equal(saveProgress({ ...progress, catches: -1 }, storage), false);
  assert.equal(saveProgress({ ...progress, catches: 4 }, storage), false);
  assert.equal(saveProgress({ ...progress, attempts: 1 }, storage), false);
  assert.equal(saveProgress({ ...progress, settings: { sound: 'yes', assist: false } } as never, storage), false);
  saveProgress(progress, storage);
  saveProgress(progress, storage);
  const backup = storage.entries.get(BACKUP_KEY);
  storage.entries.set(SAVE_KEY, '{bad');
  assert.equal(saveProgress(progress, storage), true);
  assert.equal(storage.entries.get(BACKUP_KEY), backup);
});

// An actual v1 envelope shape from the original four-character format, with its original checksum.
const oldFourSave='{"format":"pokopoko-catcher-save","checksum":"ec9c6c49","progress":{"version":1,"collection":{"rabbit":2,"bear":0,"sheep":0,"dragon":1},"settings":{"sound":false,"assist":true},"attempts":7,"grabs":5,"catches":3,"slips":2,"lastAttemptSlipped":true}}';

test('four-character v1 records gain only zeroed new counters without rewriting the original or losing progress',()=>{
  const storage=new MemoryStorage();storage.entries.set(SAVE_KEY,oldFourSave);
  const loaded=loadProgress(storage);
  assert.equal(loaded.status,'loaded');assert.equal(loaded.progress.version,1);
  assert.equal(loaded.progress.collection.rabbit,2);assert.equal(loaded.progress.collection.dragon,1);
  for(const kind of ['melon-soda-penguin','caramel-fox','banana-giraffe','dandelion-lion'] as const)assert.equal(loaded.progress.collection[kind],0);
  assert.equal(loaded.progress.attempts,7);assert.equal(loaded.progress.catches,3);
  assert.deepEqual(loaded.progress.settings,{sound:false,assist:true});
  assert.equal(storage.writes,0);assert.equal(storage.entries.get(SAVE_KEY),oldFourSave);
  loaded.progress.collection['banana-giraffe']=1;loaded.progress.catches++;loaded.progress.grabs++;
  assert.equal(saveProgress(loaded.progress,storage),true);
  assert.equal(storage.entries.get(BACKUP_KEY),oldFourSave);
  assert.deepEqual(loadProgress(storage).progress,loaded.progress);
  assert.deepEqual(importProgress(oldFourSave).collection, {...createProgress().collection,rabbit:2,dragon:1});
});

test('missing original counters and malformed added counters are still rejected and preserved',()=>{
  const broken='{"format":"pokopoko-catcher-save","checksum":"d3a2e305","progress":{"version":1,"collection":{"rabbit":2,"sheep":0,"dragon":1},"settings":{"sound":false,"assist":true},"attempts":7,"grabs":5,"catches":3,"slips":2,"lastAttemptSlipped":true}}';
  const storage=new MemoryStorage();storage.entries.set(SAVE_KEY,broken);
  assert.equal(loadProgress(storage).status,'invalid');assert.equal(storage.entries.get(SAVE_KEY),broken);assert.equal(storage.writes,0);
  for(const bad of [null,-1,'1']) {
    const p=createProgress();Object.assign(p.collection,{'caramel-fox':bad});
    assert.equal(saveProgress(p,storage),false);
  }
});
