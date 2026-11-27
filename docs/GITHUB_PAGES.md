# GitHub Pagesでの公開

個人アカウント`tkymgr`のGitHub Pagesで公開済みです（2026-11-27）。mahjongと同じGitHub Actions方式です。

- リポジトリ：`https://github.com/tkymgr/pokopoko-catcher`
- 公開URL：`https://tkymgr.github.io/pokopoko-catcher/`
- 配信ブランチ：`main`
- ワークフロー：`.github/workflows/pages.yml`

ユーザーの許可を得て公開リポジトリを作成し、ソース・画像・制作記録をpushしました。初回の[Actions実行](https://github.com/tkymgr/pokopoko-catcher/actions/runs/46000095184)は、42件のテスト・型確認・本番ビルド・Pages配信が成功しています。公開ページとPNG・JS・CSSのHTTP 200、Chromeで物理画面が起動することを確認しました。

## 設定

Viteの`base`は`./`です。`/pokopoko-catcher/`配下でも、JS・CSS・PNG・物理エンジンのチャンクを相対パスで読み込みます。独立した物理実験は公開URLの末尾に`?physics`を付けると開けます。

ワークフローはNode.js 24で`npm ci`→`npm run check`（型確認・テスト・ビルド）を実行し、成功時だけ`dist/`をPagesへ配信します。Actionsはmahjongと同じ公式ActionのコミットSHAへ固定しています。PagesとOIDCの書き込み権限は配信ジョブだけに付与します。

リポジトリのSettings → Pages → Sourceは`GitHub Actions`に設定済みです。`main`へのpush、またはActions画面の手動実行で更新します。公開後の通常の更新手順は次のとおりです。

```bash
npm run check
git add <変更したファイル>
git commit -m "変更内容"
git push origin main
```

認証情報はワークフローやソースへ記載しません。GitHub CLIで作業するときは、個人アカウント`tkymgr`であることを確認し、通常の仕事用認証を切り替えない方式を使います。

記録は配信元ごとのブラウザ内に保存されます。`localhost`と公開URLの進行情報は別で、公開によってローカルの記録を削除・上書きしません。

公式資料：[Viteの静的配信](https://vite.dev/guide/static-deploy.html#github-pages)、[GitHub Pagesのカスタムワークフロー](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
