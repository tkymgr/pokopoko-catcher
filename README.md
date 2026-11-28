# ぽこぽこキャッチャー — PlayCanvas移行作業版

横向きタブレットで遊ぶ、パステルカラーの2Dクレーンゲームです。承認された8種類とクジラのPNG、茶色の輪郭、Vueの操作・設定・コレクション画面を維持しています。

## 現在の実装

通常画面 `/` を **Vue 3 + PlayCanvas 2.24.0 + sync-ammo 0.1.2** に接続しました。PlayCanvasは正投影のPNG描画と接触物理、Vueは入力・結果・設定・保存を担当します。旧SVGの背景と取り出し穴の前板は装飾として維持しています。

- 初期盤面は8種類を1匹ずつ、計8匹の山積み。種類の並び・位置・角度・下段の匹数が開始時と補充時ごとに変わり、接触で落ち着き、プレイ後も残った山の位置・姿勢を維持します。
- くの字の左右の指を、2本の衝突部材と先端パッドで構成。有限の力のヒンジモーターで閉じ、接触・摩擦で景品を支えます。
- 通常モードは運搬中の保持力を弱め、揺れや荷重ですべりやすくしています。つかむ入力を受理したとき、約1%だけ強い指の力を選び、その回の途中では再抽選しません。強い回でも成功保証はなく、穴への実落下で獲得を決めます。
- 吊り下げ関節でクジラ本体が揺れ、加速を制限しながらゆっくり運搬します。
- 通常モードのタップは生の横座標を使います。予測ガイドや成否の抽選はありません。
- ドラゴンが横向きでも穴を塞ぎにくいよう、取り出し穴の幅を200px相当（内側約183px）に拡張。絵・床・内壁・判定・案内・アームの開始と帰還を同じ寸法へ揃えています。
- 右穴のトリガー、下向きの獲得ライン通過、景品全体の沈み込みを確認して、一度だけ加算します。
- 失敗時も自動帰還し、右穴上へ戻ってからプレイ終了。帰還中は入力できません。
- 落とした景品の位置・角度をリセットせず、横倒れや穴の縁への引っ掛かりを残して再び狙えます。
- 「やさしいモード」は明示的にONにした場合だけ、近くの狙い・モーター力・運搬速度を補助します。同じ接触物理を使うため、成功保証はありません。

段階2の接続を実装した作業版です。8種類の形状は複合形状であり、種類ごとの掴み心地、難易度、穴の縁での再挑戦は段階3で引き続き調整します。ぬいぐるみの変形・柔らかさは扱っていません。

## 起動・確認

Node.js 24系とnpmで、このフォルダーから実行します。依存は`package-lock.json`に固定しています。

```bash
npm ci
npm run dev
```

- 通常の物理ゲーム：[http://localhost:5173/](http://localhost:5173/)
- くま1匹の手動実験：[http://localhost:5173/?physics](http://localhost:5173/?physics)
- 画面サイズ確認：[http://localhost:5173/tests/tablet-preview.html](http://localhost:5173/tests/tablet-preview.html)

通常画面では盤面をタップするか、左右ボタン・矢印キーで移動し、「つかむ！」またはスペースを押します。実験画面は移動を待ってから「おろす」→下降を待つ→「とじる」→「あげる」→「ひらく」で操作します。「実験の情報」で接触形状・弱いモーター・浅い掴み・傾けた落下を確認できます。くの字の形状は両方の画面で共通です。

| コマンド | 用途 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run typecheck` | Vue・TypeScript型確認 |
| `npm test` | 物理・状態・穴判定・保存の自動テスト |
| `npm run check` | 型確認・全テスト・本番ビルド |
| `npm run build` | `dist/`へ本番ビルド |
| `npm run preview` | 本番ビルドの確認 |

## 構成と保存

| 場所 | 役割 |
| --- | --- |
| `src/App.vue` | Vueの入力・結果・設定・コレクション・保存通知 |
| `src/components/CatcherStage.vue` | 物理画面の読込・停止・破棄 |
| `src/game/catalog.ts` | 8種類のキャラクターとコレクションの基準 |
| `src/game/physics-round.ts` | 物理に依存しないラウンド・帰還・獲得の受理 |
| `src/physics/catcher-world.ts` | 景品・床・穴・吊り下げ・左右の指の剛体 |
| `src/physics/catcher-scene.ts` | PNG平面・物理姿勢からの描画 |
| `src/physics/pile-layout.ts` | 8匹の向きと、初期の重なりを避けた山積み配置 |
| `src/physics/finger.ts` | くの字の指の共通形状と描画 |
| `src/components/ChuteArt.vue`・`src/physics/contracts.ts` | 穴の共通寸法・見た目・開始と帰還の中心 |
| `src/physics/chute.ts` | 穴の通過・全体の沈み込み・重複防止 |
| `src/physics/prize-shapes.ts`・`art-hulls.ts` | 8種類の形状・画像余白・可視輪郭 |
| `src/physics/bear-world.ts`・`scene.ts` | 独立した手動物理実験 |
| `src/game/storage.ts` | 既存v1記録の検証・バックアップ・復元 |
| `src/game/game.ts` | 旧簡易モデルと共通のキャラクター定義。通常画面の物理には使わない |
| `public/art/` | 変更していない承認画像とPNG素材 |
| `docs/ASSET_PROMPTS_*.md` | 画像制作記録 |

保存形式は`Progress.version=1`、キーは`pokopoko-catcher.save.v1`、予備キーは`pokopoko-catcher.save.v1.backup`を維持します。以前の4種類だけを持つ記録は、新しい4種類のカウンターだけ0へ補完します。コレクション・設定・進行カウンターだけを保存し、剛体・接触・座標・角度・タイマーを保存しません。既存記録を読み込めない場合は上書きせず、保存失敗を画面に通知します。

## 検証

くの字の変更後、`npm run check`は51件のテスト・型確認・本番ビルドが成功しています。最新の実行結果・試行条件・未確認範囲は[CODEX_HANDOFF.md](docs/CODEX_HANDOFF.md)に記録します。`npm run check`はブラウザー実操作・実機タブレット・聴音を含みません。旧簡易モデルの成功率や旧版のブラウザー確認を、新しい物理版の結果として扱いません。

移行設計は[PLAYCANVAS_PHYSICS_PLAN.md](docs/PLAYCANVAS_PHYSICS_PLAN.md)を参照してください。配布ZIPを作成する場合は画像・制作記録・ロックファイル・引き継ぎ資料を含め、`.openai/`、`.git/`、`node_modules/`、`dist/`を除外します。

## GitHub Pages

個人アカウント`tkymgr`で公開しています。

- ゲーム：[ぽこぽこキャッチャー](https://tkymgr.github.io/pokopoko-catcher/)
- ソース：[tkymgr/pokopoko-catcher](https://github.com/tkymgr/pokopoko-catcher)

`main`へpushすると、公式Actionsで51件のテスト・型確認・本番ビルドを通した後、`dist/`をPagesへ配信します。詳細は[公開手順](docs/GITHUB_PAGES.md)を参照してください。
