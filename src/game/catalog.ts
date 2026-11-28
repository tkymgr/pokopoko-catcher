import type { ToyDefinition, ToyKind } from './types.ts';

export const ORIGINAL_KINDS=['rabbit','bear','sheep','dragon'] as const;
export const ADDED_KINDS=['melon-soda-penguin','caramel-fox','banana-giraffe','dandelion-lion'] as const;
export const TOYS: readonly ToyDefinition[] = [
  {kind:'rabbit',name:'いちごうさぎ',description:'いちごのぼうしが おきにいり。おみみをぴょこん！',color:'#efb6b5',asset:'/art/rabbit.png'},
  {kind:'bear',name:'ぷりんくま',description:'おいしいプリンを つくるのが だいすき。',color:'#edc581',asset:'/art/bear.png'},
  {kind:'sheep',name:'くもひつじ',description:'ふわふわのくもで いつも おひるね。',color:'#c7b1d8',asset:'/art/sheep.png'},
  {kind:'dragon',name:'ほしドラゴン',description:'ほしのしっぽで きらきら ごあいさつ。',color:'#a9d9c2',asset:'/art/dragon.png'},
  {kind:'melon-soda-penguin',name:'メロンソーダのペンギン',description:'アイスのぼうしで おめかし。しゅわしゅわ あわのおようふく！',color:'#b5d8b3',asset:'/art/melon-soda-penguin.png'},
  {kind:'caramel-fox',name:'キャラメルきつね',description:'キャラメルぼうしが じまん。ふさふさしっぽで ごあいさつ！',color:'#efc394',asset:'/art/caramel-fox.png'},
  {kind:'banana-giraffe',name:'バナナキリン',description:'ながいくびに おしゃれなリボン。バナナのポケット なにいれよう？',color:'#f5df9c',asset:'/art/banana-giraffe.png'},
  {kind:'dandelion-lion',name:'たんぽぽライオン',description:'おひさまみたいな たてがみ。やさしいえがおで こんにちは！',color:'#e9d87e',asset:'/art/dandelion-lion.png'},
];
export function emptyCollection():Record<ToyKind,number> {
  return Object.fromEntries(TOYS.map(t=>[t.kind,0])) as Record<ToyKind,number>;
}
