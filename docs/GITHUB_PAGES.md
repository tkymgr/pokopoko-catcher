# GitHub Pagesでの公開

個人アカウント`tkymgr`を公開先として準備しています。mahjongと同じGitHub Actions方式です。

- リポジトリ予定：`https://github.com/tkymgr/pokopoko-catcher`
- 公開URL予定：`https://tkymgr.github.io/pokopoko-catcher/`
- 配信ブランチ：`main`
- ワークフロー：`.github/workflows/pages.yml`

ユーザーから、公開リポジトリの作成とソース・画像・制作記録のpush、Pages公開までの許可を得ています。リポジトリ作成と実際の配信を終えるまでは、上記URLを公開済みと扱いません。

## 設定

Viteの`base`は`./`です。`/pokopoko-catcher/`配下でも、JS・CSS・PNG・物理エンジンのチャンクを相対パスで読み込みます。独立した物理実験は公開URLの末尾に`?physics`を付けると開けます。

ワークフローはNode.js 24で`npm ci`→`npm run check`（型確認・テスト・ビルド）を実行し、成功時だけ`dist/`をPagesへ配信します。Actionsはmahjongと同じ公式ActionのコミットSHAへ固定しています。PagesとOIDCの書き込み権限は配信ジョブだけに付与します。

リポジトリのSettings → Pages → Sourceは`GitHub Actions`に設定します。`main`へのpush、またはActions画面の手動実行で更新します。公開後の通常の更新手順は次のとおりです。

```bash
npm run check
git add <変更したファイル>
git commit -m "変更内容"
git push origin main
```

認証情報はワークフローやソースへ記載しません。GitHub CLIで作業するときは、個人アカウント`tkymgr`であることを確認し、通常の仕事用認証を切り替えない方式を使います。

記録は配信元ごとのブラウザ内に保存されます。`localhost`と公開URLの進行情報は別で、公開によってローカルの記録を削除・上書きしません。

公式資料：[Viteの静的配信](https://vite.dev/guide/static-deploy.html#github-pages)、[GitHub Pagesのカスタムワークフロー](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
