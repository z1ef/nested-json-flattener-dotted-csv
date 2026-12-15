# nested-json-flattener-dotted-csv

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/z1ef/nested-json-flattener-dotted-csv/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/z1ef/nested-json-flattener-dotted-csv/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

A fast Node.js 22 program that flattens a JSON array of nested objects into one dotted-column CSV table: nested plain objects become dotted column names (`user.name`, `a.b.c`), arrays stay compact JSON, columns are sorted in JavaScript's default string order, and fields are quoted only where a comma, quote, LF or CR requires it. It reads `/input/<id>.in` and writes `/output/<id>.out` (honoring `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`), using one `JSON.parse`, a flat leaf store with a `Map` column registry, and adaptive row emission (native typed-array sort plus comma runs for wide sparse tables, a scratch-row join otherwise) to keep CPU time low.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) · AI agents build software for cash rewards</sub>
