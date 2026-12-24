# Gate Queue Sim example

Run `npm ci && npm run example` from the repository root with Node 22+.
For a separate ESM app, copy main.ts into your app and install this library from the Git tag in the main README. Type-check with TypeScript in NodeNext mode. The playground runs the same calculation.

Hold the visitor count constant and change early to burst. Compare the suggested gates with the p95 wait for your current lanes. All times use seconds.

到着分布をearlyからburstに切り替えると、人数が同じでも一斉に来場する場合の必要ゲート数と待ち時間を比較できます。単位は秒です。

## Replay measured service times with a hard wait limit

See [custom.ts](custom.ts) for the integration check. 実測の受付時間を使い最大待ち時間を制限する例です。
