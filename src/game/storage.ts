import { TOYS, ADDED_KINDS } from './catalog.ts';
import { createProgress, MAX_COUNT } from './game.ts';
import type { LoadProgressResult, Progress, StorageLike, ToyKind } from './types.ts';

export const SAVE_KEY = 'pokopoko-catcher.save.v1';
export const BACKUP_KEY = `${SAVE_KEY}.backup`;
const FORMAT = 'pokopoko-catcher-save';

function storageOrDefault(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage;
  try { return typeof localStorage === 'undefined' ? undefined : localStorage; } catch { return undefined; }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('記録の形式が正しくありません。');
  return value as Record<string, unknown>;
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > MAX_COUNT) throw new Error('記録の数が正しくありません。');
  return value;
}

function validate(value: unknown): Progress {
  const source = record(value);
  if (source.version !== 1) throw new Error('このバージョンの記録には対応していません。');
  const collectionRaw = record(source.collection);
  const collection = {} as Record<ToyKind, number>;
  for (const toy of TOYS) {
    const added=(ADDED_KINDS as readonly string[]).includes(toy.kind);
    collection[toy.kind]=added&&!Object.hasOwn(collectionRaw,toy.kind)?0:count(collectionRaw[toy.kind]);
  }
  const settings = record(source.settings);
  if (typeof settings.sound !== 'boolean' || typeof settings.assist !== 'boolean' || typeof source.lastAttemptSlipped !== 'boolean') throw new Error('設定の記録が正しくありません。');
  const progress: Progress = {
    version: 1, collection, settings: { sound: settings.sound, assist: settings.assist },
    attempts: count(source.attempts), grabs: count(source.grabs), catches: count(source.catches), slips: count(source.slips),
    lastAttemptSlipped: source.lastAttemptSlipped,
  };
  const collected = Object.values(collection).reduce((sum, value) => sum + value, 0);
  if (progress.catches !== collected || progress.grabs < progress.catches || progress.attempts < progress.grabs || progress.slips > progress.grabs) throw new Error('記録の合計が一致しません。');
  return progress;
}

function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 0x01000193); }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function encode(progress: Progress): string {
  return JSON.stringify({ format: FORMAT, checksum: checksum(JSON.stringify(progress)), progress });
}

function decode(text: string): Progress {
  if (text.length > 30000) throw new Error('記録が大きすぎます。');
  const envelope = record(JSON.parse(text));
  if (envelope.format !== FORMAT || checksum(JSON.stringify(envelope.progress)) !== envelope.checksum) throw new Error('記録を確認できませんでした。');
  return validate(envelope.progress);
}

export function saveProgress(progress: Progress, storage?: StorageLike): boolean {
  const target = storageOrDefault(storage);
  if (!target) return false;
  try {
    const clean = validate(progress);
    const previous = target.getItem(SAVE_KEY);
    if (previous !== null) {
      try { decode(previous); target.setItem(BACKUP_KEY, previous); } catch { /* Keep an older valid backup. */ }
    }
    target.setItem(SAVE_KEY, encode(clean));
    return true;
  } catch { return false; }
}

/** Reading never initializes, repairs or overwrites storage as a side effect. */
export function loadProgress(storage?: StorageLike): LoadProgressResult {
  const empty = { progress: createProgress(), recovered: false };
  const target = storageOrDefault(storage);
  if (!target) return { ...empty, status: 'unavailable', error: 'このブラウザでは記録を保存できません。' };
  let foundInvalid = false;
  try {
    for (const key of [SAVE_KEY, BACKUP_KEY]) {
      const text = target.getItem(key);
      if (text === null) continue;
      try {
        const progress = decode(text);
        const recovered = key === BACKUP_KEY;
        return { progress, status: 'loaded', recovered, ...(recovered ? { error: 'ひとつ前の記録からコレクションを戻しました。' } : {}) };
      } catch { foundInvalid = true; }
    }
  } catch { return { ...empty, status: 'unavailable', error: '記録を読み込めません。元の記録は変更していません。' }; }
  return foundInvalid
    ? { ...empty, status: 'invalid', error: '記録を確認できませんでした。元の記録はそのまま残しています。' }
    : { ...empty, status: 'fresh' };
}

export function exportProgress(progress: Progress): string {
  return JSON.stringify(JSON.parse(encode(validate(progress))), null, 2);
}

export function importProgress(text: string): Progress {
  return decode(text);
}
