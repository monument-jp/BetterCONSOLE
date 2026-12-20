# BetterCONSOLE

Node.js 22 以上の組込機能だけで動く BetterJAV 用CLIです。認証・年齢確認はブラウザ上で行います。

```sh
npm link
betterconsole jav tags ハイビジョン
betterconsole jav feed --and ハイビジョン --or 単体作品 --not ドラマ
betterconsole jav feed --and ハイビジョン --print-url
betterconsole jav feed --and 4913faae-3ad7-453f-945c-9b4a340a082c
npm test
```

`--and`、`--or`、`--not` は反復でき、合計30件まで。異なるグループはANDで結合します。名前はNFKC・大小文字・連続空白を正規化して完全一致で解決します。`tags` は同じ正規化による部分一致検索です。曖昧な名前はUUIDを指定してください。UUID直接指定はタグ名の取得を必要としません。

既定では macOS の `open`、Windows の `rundll32.exe`、Linux の `xdg-open` でOSのブラウザを開きます。シェルを介さず引数を渡します。`--print-url` はURLを表示するだけです。

## 公開データ

固定ホスト `https://betterjav.net/feed` の通常の公開HTMLから Next Flight の `ngTagOptions` をJSONとして読み取ります。JavaScriptを実行しません。タグ名の専用安定APIではないため、公開形式変更時は明示的に失敗します。認証回避や非公開APIは利用しません。`/api/feed/tag-counts` はUUIDと整数の対応のみでタグ名を含みません。

取得には15秒・4MiBの上限を設け、外部リダイレクトを追いません。個人設定やトークンを保存しません。UUID指定時の存在確認はブラウザ側のサイトに任せます。
