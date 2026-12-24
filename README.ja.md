# Gate Queue Sim

来場分布と受付秒数から待ち時間と必要ゲート数を試算します。

[デモを試す](https://takumi-dev.github.io/gate-queue-sim/) · [英語版とAPI](README.md) · [サンプル](example/) · [MIT](LICENSE)

## 使い方

到着分布をearlyからburstに切り替えると、人数が同じでも一斉に来場する場合の必要ゲート数と待ち時間を比較できます。単位は秒です。

初期値での結果は「この到着分布で95%の待ち時間を120秒以内にするには8ゲート」です。

`docs/index.html` はブラウザだけで試せます。アプリに組み込む場合はGitとNode.js 22以上を用意し、ESMのプロジェクトで次を実行してください。

```sh
npm install github:takumi-dev/gate-queue-sim#v0.1.0
```

## 実測の受付時間を使い最大待ち時間を制限する

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';
const observed = [
  { arrivalSec: 0, serviceSec: 25 },
  { arrivalSec: 1, serviceSec: 3 },
];
const lanes = requiredGates(observed, 10, 'max', 4);
if (lanes === null || simulateGates(observed, lanes).maxWaitSec > 10)
  throw Error('Plan exceeds target');
```

共通の待ち列から同じ条件のゲートに進むモデルです。実測に近い分布を使い、複数のシードで検討してください。

リポジトリ直下で `npm ci`、`npm test`、`npm run example` の順に実行すると基本例と応用例を確認できます。
