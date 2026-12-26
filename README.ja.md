# Gate Queue Sim

受付の行列をシミュレーションするTypeScriptライブラリです。来場者の到着時刻と1人あたりの受付時間をもとに、窓口を増やすと待ち時間がどれだけ短くなるか、目標を満たすには最低何か所必要かを試算できます。

[デモを試す](https://takumi-dev.github.io/gate-queue-sim/?lang=ja) · [利用者と活用例](#利用者と活用例) · [使い方](#基本の使い方) · [English](README.md) · [API](src/index.ts) · [サンプル](example/) · [MIT](LICENSE)

## 使用例　450人のうち95%以上が2分以内に受付を始めるには？

1列に並び、空いたゲートから順に1人12秒で受け付けます。目標は **来場者の95%以上が、並んでから120秒以内に受付を開始できること**。15分間の序盤に到着が集中する場合と、全員が同時に来る場合を比べます。

![待ち時間の95パーセンタイルは、序盤集中なら8ゲートで116秒、一斉到着なら39ゲートで120秒。](docs/gate-count.ja.png)

序盤に集中する場合、待ち時間の95パーセンタイル（`p95WaitSec`）は7ゲートで152秒、**8ゲートで116秒**。一斉到着では38ゲートでも132秒かかり、**39ゲートで120秒**になります。この試算はサンプルの到着時刻（`seed: 42`）での結果です。

[デモ](https://takumi-dev.github.io/gate-queue-sim/?lang=ja)で「序盤集中と一斉到着を比較」を押してください。現在の4ゲートから、あと何か所必要かも確認できます。

[docs/index.html](docs/index.html) を保存するとオフラインでも試せます。設定に合わせて変わるサンプルは「コードをコピー」で取得できます。

## 利用者と活用例

| 利用者 | 活用例 |
|---|---|
| イベント会社 | 開場直後に来場者が集中する場合と、時間指定で分散する場合の受付数を比べる。 |
| 自治体の窓口担当者 | 申請の所要時間と来庁時刻から、繁忙日に開く窓口数を試算する。 |
| 遊園地 | 送迎バスの到着が重なるとき、入園ゲートの待ち時間を調べる。 |
| スタジアム運営者 | 試合開始前の手荷物確認にかかる時間を変えて、必要な検査レーン数を比べる。 |
| 小売店 | セール開始時に臨時レジを増やす効果を見積もる。 |

## 導入

Gitからの導入時にTypeScriptをビルドします。実行時の外部依存はありません。アプリに組み込む場合はGitとNode.js 22以上を用意し、ESMのプロジェクトで次を実行してください。

```sh
npm install github:takumi-dev/gate-queue-sim#v0.1.0
```

手元のソースから使う場合は、リポジトリ直下で `npm ci`、`npm pack` の順に実行します。アプリのフォルダで `npm install /path/to/gate-queue-sim-0.1.0.tgz` を実行してください。

## 基本の使い方

**`arrivals` で到着時刻を作る → `simulateGates` で今の待ち時間を計算 → `requiredGates` で増設数を決める**

開場から15分間に450人が到着します。現在の4か所での待ち時間と、追加で必要なゲート数を調べます。

導入先のアプリで、次のコードを `example.mts` に保存し、Node.js 22.18以降で `node example.mts` を実行してください。末尾の `// =>` が期待する出力です。

```ts
import { arrivals, simulateGates, requiredGates } from 'gate-queue-sim';

// 1. 来場者数、1人の受付にかかる秒数、現在のゲート数を決める。
const visitorCount = 450;
const serviceSeconds = 12;
const gateCount = 4;
const profile = 'early';

// 2. 15分間の到着を再現。seed を固定すれば同じ到着順で比較できる。
const line = arrivals({
  visitors: visitorCount, windowSec: 15 * 60,
  serviceSec: serviceSeconds, profile, seed: 42,
});

// 3. line をそのまま使い、現在の4ゲートの待ち時間を調べる。
const result = simulateGates(line, gateCount);

// 4. 同じ列で、95%の人が120秒以内に受付を始められる最少の総数を探す。
const needed = requiredGates(line, 120);

// 必要総数から稼働中のゲート数を引く。上限内で達成できない場合は null のまま。
const extra = needed === null ? null : Math.max(0, needed - gateCount);
console.log(result.p95WaitSec, extra); // => 481 4
```

| 条件・確認箇所 | 結果の読み方 |
|---|---|
| `gateCount = 4` | `481 4` は待ち時間の95パーセンタイルが481秒（8分1秒）、追加が4か所という意味です。 |
| `gateCount = 8` | `116 0`。目標の120秒以内に収まり、追加は不要です。 |
| 4か所に戻し `profile = 'burst'` | `1272 35`。一斉到着で必要総数が39か所になり、39−4＝35か所の追加です。 |

`line` の各要素は1人分で、`arrivalSec` が開場から到着までの秒数、`serviceSec` が受付にかかる秒数です。実測値があれば次の例のように直接渡せます。待ち時間に本人の受付時間は含みません。

## 実測の受付時間を使い最大待ち時間を制限する

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';
const observed = [
  { arrivalSec: 0, serviceSec: 25 },
  { arrivalSec: 1, serviceSec: 3 },
];

// 1窓口だと2人目は25−1＝24秒待つ。最大10秒以内には2窓口が必要。
const lanes = requiredGates(observed, 10, 'max', 4);
if (lanes === null || simulateGates(observed, lanes).maxWaitSec > 10)
  throw Error('目標の待ち時間を超えています');
```

## 用意できるゲート数で足りるか調べる

同時に2人が到着すると、1台では2人目が30秒待ちます。`requiredGates` の第4引数は用意できる台数です。待ち時間を0秒にできない場合は `null`、上限を2台に変えると `2` が返ります。

`visits` の `index` は元の配列の位置です。担当の `gate` と受付の開始・終了（`startSec`、`endSec`）、待ち時間（`waitSec`）を確認できます。`peakQueue` は受付中の人を除いた最大待ち人数です。

`simulateGates(input, gates)` は平均（`meanWaitSec`）、95パーセンタイル（`p95WaitSec`）、最長（`maxWaitSec`）の待ち時間と、最後の受付が終わる時刻（`finishSec`）を秒単位で返します。`requiredGates(input, targetSec, metric, cap)` の目標も秒単位です。`metric` は既定で `p95`、全員を目標以内に収めるなら `max` を指定します。来場者が0人なら必要台数も0です。

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';

const line = [{ arrivalSec: 0, serviceSec: 30 }, { arrivalSec: 0, serviceSec: 30 }];

// 1窓口しか使えないと2人目は30秒待つ。待ち時間ゼロは達成できない。
console.log(simulateGates(line, 1).maxWaitSec, requiredGates(line, 0, 'max', 1)); // => 30 null
```

## APIと制約

`arrivals` · `simulateGates` · `requiredGates`

時間は同じ起点からの整数秒です。1人ごとに `arrivalSec` と `serviceSec` を渡すこともできます。共通の先着順の列から常時稼働する同一条件のゲートへ進み、同時に空く場合は番号の小さい方を使います。95パーセンタイルは順位を切り上げて求めます。

`requiredGates` は二分探索で必要数を求め、上限でも足りなければnullを返します。最大待ち時間を基準にするには `max` を選びます。移動、故障、列の変更は想定していません。人員配置を決める前に複数のシードで試してください。

| 設定 | 動作 |
|---|---|
| `profile` | `steady` は等間隔、`uniform` は一様ランダム、`early` は序盤に集中、`burst` は全員同時。 |
| `seed` | 符号なし32ビット整数。既定は1。 |

## 開発と動作確認

リポジトリ直下で実行します。

```sh
npm ci
npm test
npm run check:examples
npm run example
npm pack --dry-run
```

[デモ](docs/index.html)にはライブラリと[基本例](example/main.ts)が含まれます。変更後は `npm run build` で再生成してください。生成されるTypeScriptの型宣言にも使用例が含まれます。CIで使用例の型検査と基本例・応用例の実行を行います。[開発ガイド](CONTRIBUTING.md)にテストと個人情報の取り扱いをまとめています。
