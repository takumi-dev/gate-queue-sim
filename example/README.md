# Gate Queue Sim example

到着時刻と1人あたりの受付時間から、窓口の数を変えたときの待ち時間を見積もれます。目標の待ち時間に収まる最少の窓口数も分かります。

開場から15分間で450人が来場する場合、受付が4か所あれば足りるかを調べます。来場者の95%が2分以内に受付を始められるようにするには、あと4か所必要です。到着のしかたを `early`（序盤に集中）から `burst`（一斉に到着）に変えると、必要な数を比較できます。

Node.js 22以上でリポジトリ直下から `npm ci && npm run example` を実行します。別のESMアプリでは[日本語ガイド](../README.ja.md)に従ってGitタグから導入し、[main.ts](main.ts)をコピーしてTypeScriptのNodeNextモードで型検査します。[デモ](../docs/index.html)でも同じ計算を試せます。

## English

Use arrival and service times to compare staffing levels or find the fewest desks that meet a wait target.

Estimate the 95th percentile wait at four gates and how many more gates are needed at opening time. Hold the visitor count constant and change early to burst. Compare the wait times and the number of extra gates needed in each case. All times use seconds.

Run `npm ci && npm run example` from the repository root with Node 22+.
For a separate ESM app, copy main.ts into your app and install this library from the Git tag in the main README. Type-check with TypeScript in NodeNext mode. The playground runs the same calculation.

## Replay measured service times with a hard wait limit

See [custom.ts](custom.ts) for the integration check. 実測の受付時間を使い最大待ち時間を制限する例です。
