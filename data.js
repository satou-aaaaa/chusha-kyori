// 駐車禁止は何m？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、e-Gov 法令検索の道路交通法 第44条（停車及び駐車を禁止する場所）・第45条（駐車を禁止する場所）に書いてあることだけ（2026-11-17 に読んだ。下の SRC）。
// 1問は、場所を見て、車をとめてはいけない範囲（その場所の中・1m・3m・5m・10m以内）を選ぶ。正解したら2段目「停車もだめ？駐車だけだめ？」を選ぶ。
// 道路標識・標示で別に決まる場所・時間制限駐車区間・第45条第2項（右側の余地3.5m）・反則金や違反点数は扱わない。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS は最後に足すだけにし、足す種類には since:"YYYY-MM-DD"（出し始める日・公開の翌日以降）を付ける。
// 日の抽選はその日にあった種類だけから選ぶので、過去の日と今日の5問は変わらない。言い回し（選び肢・問いの文）は足さない（保存ずみの tag から別の文ができるため）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    d44: ["e-Gov 法令検索「道路交通法」第44条", "https://laws.e-gov.go.jp/law/335AC0000000105"],
    d45: ["e-Gov 法令検索「道路交通法」第45条", "https://laws.e-gov.go.jp/law/335AC0000000105"],
  };

  // 選び肢になる範囲（5。短い順）
  const LEVELS = ["その場所の中", "1m以内", "3m以内", "5m以内", "10m以内"];
  // 2段目「停車もだめ？駐車だけだめ？」の2つ（第44条か第45条かで決まる）
  const GRP_OF = {};
  const GROUPS = {
    teisha: { name: "停車もだめ", sub: "駐停車禁止（第44条）" },
    chusha: { name: "駐車だけだめ", sub: "駐車禁止（第45条）" },
  };
  const GRP_WHY = {
    teisha: "第44条の場所は「停車し、又は駐車してはならない」場所です。人の乗り降りのための短い停車もできません。",
    chusha: "第45条の場所は「駐車してはならない」場所です。駐車はだめですが、人の乗り降りなどの停車はできます。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end

  // 選び肢：やさしいは3つ（まぎらわしい範囲 near を入れない）、ふつうは4つ、むずかしいは4つ（near を1つ必ず入れる）
  // 2026-12-24 以降の日と練習は、正解より短い選び肢の数を同じ割合で決める（正解が長さの真ん中に集まる偏り 91/116 を直す。過去の日は変えない）
  // 選び肢の範囲は5つだけだと、正解が中ほど（3m・5m）の問いは、どう選んでも正解が真ん中になる。正解にならない広い範囲を2つ足す（どの問いの正解にもならない）
  const FRESH_FROM = "2026-12-24", EXTRA = ["15m以内", "20m以内"], ALL = [...LEVELS, ...EXTRA];
  function distract(R, a, lv, near, fresh) {
    const all = (fresh ? ALL : LEVELS).map((_, i) => i).filter((i) => i !== a);
    if (fresh) {
      if (lv === 0) return wrongByRank(R, a, all.filter((i) => !near.includes(i)), 2);
      if (lv === 1) return wrongByRank(R, a, all, 3);
      const n1 = pickN(R, all.filter((i) => near.includes(i)), 1);
      return [...n1, ...wrongByRank(R, a, all.filter((i) => i !== n1[0]), 2)];
    }
    if (lv === 0) return pickN(R, all.filter((i) => !near.includes(i)), 2);
    if (lv === 1) return pickN(R, all, 3);
    const nb = all.filter((i) => near.includes(i)), rest = all.filter((i) => !near.includes(i));
    return [...pickN(R, nb, 1), ...pickN(R, rest, 2)];
  }
  function basyoQ(a, sit, near) {
    return (R, lv, fresh) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, a, lv, near, fresh);
      const q = sit[si] + "　車をとめてはいけない、いちばん広い範囲は？";
      return { type: "act", media: sit.media, q, opts: shuffle(R, [a, ...ds]).map((i) => ALL[i]), ans: LEVELS[a], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // id：種類、lv：難しさ、ans：答えの範囲、grp：停車もだめ（teisha）か駐車だけだめ（chusha）か、name：帳に出す名前、look：1回目のヒント、key：2回目のヒント（条文の言葉）、why：説明、sit：言い方、near：まぎらわしい範囲、media：問いの見出し
  const K = (id, lv, ans, grp, name, look, key, why, sit, near = [], media = "場所") => {
    const a = LEVELS.indexOf(ans), nr = near.map((n) => LEVELS.indexOf(n));
    if (a < 0 || nr.some((i) => i < 0)) throw new Error("範囲の名前がちがう: " + id);
    if (!GROUPS[grp]) throw new Error("2段目がちがう: " + id);
    sit.media = media;
    return { id, lv, a, ans, grp, near: nr, name, look, key, why, src: [grp === "teisha" ? "d44" : "d45"], make: basyoQ(a, sit, nr) };
  };

  const KINDS = [
    // ---- やさしい（よく見る場所） ----
    K("kosaten", 0, "その場所の中", "teisha", "交差点の中", "道と道が交わる所そのものです。", "交差点、横断歩道、自転車横断帯、踏切…",
      "交差点は、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["交差点の中。", "道と道が交わる交差点の中。", "信号のある交差点の中。", "十字路の交差点の中。", "大きな交差点の中。"], ["5m以内"]),
    K("odan", 0, "その場所の中", "teisha", "横断歩道の上", "人がわたる所そのものです。", "交差点、横断歩道、自転車横断帯、踏切…",
      "横断歩道は、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["横断歩道の上。", "しまもようの横断歩道の上。", "横断歩道の白いしまの上。", "人が道をわたる横断歩道の上。", "学校の前の横断歩道の上。"], ["5m以内"]),
    K("fumikiri-mae", 0, "10m以内", "teisha", "踏切の前後", "列車の通る所の前後は、いちばん長い範囲です。", "踏切の前後の側端からそれぞれ前後に十メートル以内の部分",
      "踏切の前後の端から10m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第6号）。",
      ["踏切の手前と先。踏切の端からはかる。", "線路の踏切の前後。", "踏切をわたる前の所。踏切の端からはかる。", "踏切をわたったすぐ先。踏切の端からはかる。", "線路の踏切の手前。端からはかる。"], ["5m以内"]),
    K("shokasen", 0, "5m以内", "chusha", "消火栓のそば", "火事のとき消防車がすぐ使う所です。", "消火栓、指定消防水利の標識が設けられている位置…から五メートル以内の部分",
      "消火栓から5m以内は、駐車してはいけません（道路交通法 第45条第1項第4号）。",
      ["道にある消火栓のそば。", "消火栓の標識が立っている所のそば。", "消火栓のふたがある所のそば。", "消防が使う消火栓のそば。", "道ばたの消火栓のそば。"], ["3m以内"]),
    K("kasai", 0, "1m以内", "chusha", "火災報知機のそば", "いちばん短い範囲です。", "火災報知機から一メートル以内の部分",
      "火災報知機から1m以内は、駐車してはいけません（道路交通法 第45条第1項第5号）。",
      ["道ばたの火災報知機のそば。", "赤い火災報知機が置いてある所のそば。", "火災報知機のすぐそば。", "火事を知らせる火災報知機のそば。", "道にある火災報知機のそば。"], ["3m以内"]),
    K("deiriguchi", 0, "3m以内", "chusha", "駐車場の出入口のそば", "車が出入りする所です。", "…道路に接する自動車用の出入口から三メートル以内の部分",
      "駐車場や車庫など、道の外の施設の自動車用の出入口から3m以内は、駐車してはいけません（道路交通法 第45条第1項第1号）。",
      ["駐車場の、車が出入りする入口のそば。", "車庫の出入口のそば。", "お店の駐車場の、自動車用の出入口のそば。", "車の修理工場の、自動車用の出入口のそば。", "月ぎめ駐車場の、自動車用の出入口のそば。"], ["5m以内"]),
    // ---- ふつう ----
    K("kosaten-5", 1, "5m以内", "teisha", "交差点のかど", "横断歩道の前後と同じ長さです。", "交差点の側端又は道路の曲がり角から五メートル以内の部分",
      "交差点の端から5m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第2号）。",
      ["交差点の手前。交差点の端からはかる。", "交差点のかどのそば。", "交差点をすぎたすぐ先。交差点の端からはかる。", "信号のある交差点の手前。", "交差点の角のそば。端からはかる。"], ["10m以内"]),
    K("odan-mae", 1, "5m以内", "teisha", "横断歩道の前後", "交差点のかどと同じ長さです。", "横断歩道又は自転車横断帯の前後の側端からそれぞれ前後に五メートル以内の部分",
      "横断歩道の前後の端から5m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第3号）。",
      ["横断歩道の手前と先。横断歩道の端からはかる。", "横断歩道の前後。", "横断歩道をすぎたすぐ先。横断歩道の端からはかる。", "横断歩道の手前。", "横断歩道の手前と先。"], ["10m以内"]),
    K("bus", 1, "10m以内", "teisha", "バス停のそば", "踏切の前後と同じ長さです。", "乗合自動車の停留所…を表示する標示柱又は標示板が設けられている位置から十メートル以内の部分",
      "バス停の標示柱から10m以内は、バスが走る時間のあいだ、停車も駐車もしてはいけません（道路交通法 第44条第1項第5号）。",
      ["バスが走る時間の、バス停の標示柱のそば。", "バス停の看板が立っている所のそば（バスが走る時間）。", "バスが走る時間の、バス停の標示板のそば。", "路線バスの停留所の標示柱のそば（運行時間中）。", "バス停の標示柱のそば（バスの運行時間中）。"], ["5m以内"]),
    K("tunnel", 1, "その場所の中", "teisha", "トンネルの中", "その場所そのものです。", "…踏切、軌道敷内、坂の頂上付近、勾配の急な坂又はトンネル",
      "トンネルは、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["トンネルの中。", "山をぬけるトンネルの中。", "長いトンネルの中。", "短いトンネルの中。", "町の中のトンネルの中。"], ["10m以内"]),
    K("koji", 1, "5m以内", "chusha", "道路工事の区域のそば", "消火栓と同じ長さです。", "道路工事が行なわれている場合における当該工事区域の側端から五メートル以内の部分",
      "道路工事をしているときは、工事区域の端から5m以内に駐車してはいけません（道路交通法 第45条第1項第2号）。",
      ["道路工事をしている区域の端のそば。", "工事中の道の、工事区域のそば。", "道路工事が行われている区域のそば。", "工事をしている区域の、端のそば。", "道路工事中の、工事区域の端のそば。"], ["10m以内"]),
    K("saka", 1, "その場所の中", "teisha", "坂の頂上付近", "その場所そのものです。", "…坂の頂上付近、勾配の急な坂又はトンネル",
      "坂の頂上付近と勾配の急な坂は、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["坂の頂上付近。", "勾配の急な坂の途中。", "上り坂の頂上のあたり。", "下り坂の急な所。", "勾配の急な上り坂。"], ["5m以内"]),
    // ---- むずかしい（似た場所・例外） ----
    K("anzen", 2, "10m以内", "teisha", "安全地帯の前後", "バス停と同じ長さです。", "安全地帯の左側の部分及び当該部分の前後の側端からそれぞれ前後に十メートル以内の部分",
      "安全地帯のある道では、その左側と、前後の端から10m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第4号）。",
      ["路面電車の安全地帯がある道の、安全地帯の前後。", "安全地帯の左側の部分の前後。", "安全地帯の左側の部分の、手前。", "安全地帯の左側の部分の、先。", "安全地帯の左側の部分の、前後。"], ["5m以内"]),
    K("jitensha-odan", 2, "その場所の中", "teisha", "自転車横断帯の上", "横断歩道と同じ決まりです。", "交差点、横断歩道、自転車横断帯、踏切…",
      "自転車横断帯は、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["自転車横断帯の上。", "自転車がわたる自転車横断帯の上。", "自転車横断帯の、路面に書かれた帯の上。", "交差点にある自転車横断帯の上。", "自転車横断帯の上（自転車がわたる帯）。"], ["5m以内"]),
    K("jitensha-mae", 2, "5m以内", "teisha", "自転車横断帯の前後", "横断歩道の前後と同じ長さです。", "横断歩道又は自転車横断帯の前後の側端からそれぞれ前後に五メートル以内の部分",
      "自転車横断帯の前後の端から5m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第3号）。",
      ["自転車横断帯の手前と先。端からはかる。", "自転車横断帯の前後。", "自転車横断帯の手前。", "自転車横断帯をすぎたすぐ先。", "自転車横断帯の前後。端からはかる。"], ["10m以内"]),
    K("kido", 2, "その場所の中", "teisha", "軌道敷内", "路面電車が走る所そのものです。", "…踏切、軌道敷内、坂の頂上付近…",
      "路面電車の軌道敷内は、その場所の中で停車も駐車もしてはいけません（道路交通法 第44条第1項第1号）。",
      ["路面電車の線路がある軌道敷内。", "道の中の、路面電車の軌道敷内。", "路面電車が走る軌道敷内。", "路面電車の線路の上（軌道敷内）。", "路面電車の軌道敷内（線路のある所）。"], ["10m以内"]),
    K("magarikado", 2, "5m以内", "teisha", "道路の曲がり角", "交差点のかどと同じ決まりです。", "交差点の側端又は道路の曲がり角から五メートル以内の部分",
      "道路の曲がり角から5m以内は、停車も駐車もしてはいけません（道路交通法 第44条第1項第2号）。",
      ["交差点ではない、道路の曲がり角のそば。", "道が曲がっている角のそば。", "カーブの曲がり角のそば。", "直角に曲がる道の曲がり角のそば。", "道路の曲がり角のそば。"], ["3m以内"]),
    K("bosui", 2, "5m以内", "chusha", "防火水槽の吸水口のそば", "消火栓と同じ決まりです。", "消防用防火水槽の吸水口若しくは吸管投入孔から五メートル以内の部分",
      "消防用防火水槽の吸水口や吸管投入孔から5m以内は、駐車してはいけません（道路交通法 第45条第1項第4号）。",
      ["消防用防火水槽の吸水口のそば。", "防火水槽の吸管投入孔のそば。", "消防用防火水槽の吸水口のすぐそば。", "道に接した防火水槽の吸管投入孔のそば。", "防火水槽の吸水口のそば。"], ["3m以内"]),
    K("shobo-kigu", 2, "5m以内", "chusha", "消防用機械器具の置場のそば", "消防のための場所です。", "消防用機械器具の置場…の側端又はこれらの道路に接する出入口から五メートル以内の部分",
      "消防用機械器具の置場の端や出入口から5m以内は、駐車してはいけません（道路交通法 第45条第1項第3号）。",
      ["消防の機械器具の置場の出入口のそば。", "消防用機械器具の置場の端のそば。", "消防の機械器具の置場の、道に接する出入口のそば。", "消防用機械器具の置場のそば。端からはかる。", "消防用機械器具の置場の出入口のそば。"], ["3m以内"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv, date) => KINDS.filter((k) => k.lv === lv && (!date || !k.since || k.since <= date)).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "kosaten|2026-11-18:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv, freshTag(tag, FRESH_FROM));
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], src: k.src.map((s) => SRC[s]), ...p };
  }
  // 同じ問題かを見分ける鍵（種類・言い方・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0, date), 2), n = pickN(R, kindsOf(1, date), 2), h = pickN(R, kindsOf(2, date), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）。2026-12-23 から、前の日の上級の種類を出さず、前の2日の種類も後回しにする（種類が足りないときは前の日の種類を最小限だけ使う）。それより前の日は作ったときのまま
  const HARD_FROM = "2026-12-23";
  const dayBefore = (d) => new Date(Date.parse(d + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);
  const hardMemo = new Map();
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2, date).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (date < HARD_FROM) return hardOld(date);
    const tagsOf = (d) => (d < HARD_FROM ? hardOld(d) : hardMemo.get(d));
    const chain = [];
    for (let d = date; d >= HARD_FROM && !hardMemo.has(d); d = dayBefore(d)) chain.push(d);
    for (const d of chain.reverse()) {
      const dh = dailyTags(d)[4].split("|")[0], R = rng(seedOf("hard:" + d));
      const p1 = new Set(tagsOf(dayBefore(d)).map((t) => t.split("|")[0])), p2 = new Set(tagsOf(dayBefore(dayBefore(d))).map((t) => t.split("|")[0]));
      const cand = kindsOf(2, d).filter((x) => x !== dh);
      const tiers = [cand.filter((x) => !p1.has(x) && !p2.has(x)), cand.filter((x) => !p1.has(x) && p2.has(x)), cand.filter((x) => p1.has(x))];
      const h = [];
      for (const t of tiers) h.push(...pickN(R, t, 3 - h.length));
      hardMemo.set(d, h.map((id, i) => `${id}|${d}:h${i}`));
    }
    return hardMemo.get(date).slice();
  }

  const CKR = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, LEVELS, ORGS: LEVELS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = CKR; else root.CKR = CKR;
})(typeof self !== "undefined" ? self : this);
