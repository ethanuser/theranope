/* Theranope: story content. Each trick has a scheme (Liz cheats, p drops), a freeze question,
   a red flag (the name of what broke) and a bust card for the collapse.
   Scene builders get (root, ctx): ctx.anim is false when the presenter steps backwards, so every
   builder must also draw its finished state instantly. ctx.later(ms, fn) schedules safely, and
   ctx.click(fn) queues a step that plays on the presenter's next click (→, Space, N). */
(function () {
  /* ---------- helpers ---------- */
  const E = (tag, cls = "", css = "", html = "") => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (css) n.style.cssText = css;
    if (html) n.innerHTML = html;
    return n;
  };
  const P = (name, h, over) => { const i = Sprite.img(name, 1, over || {}); i.style.height = h + "cqw"; i.style.width = "auto"; return i; };
  const at = (n, x, y) => { n.style.left = x + "cqw"; n.style.top = y + "cqw"; return n; };
  const add = (root, n, x, y) => { root.append(x == null ? n : at(n, x, y)); return n; };
  const pop = (ctx, n, delay = 0, from = "translateY(1.5cqw)") => {
    if (ctx.anim) n.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 360, delay, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" });
    return n;
  };
  const onClick = (ctx, fn) => (ctx.anim && ctx.click ? ctx.click(fn) : fn());
  // keep an element hidden until the presenter clicks, then pop it in
  const hideUntil = (ctx, n, from = "translateY(1.5cqw)") => {
    if (!(ctx.anim && ctx.click)) return n;
    n.style.visibility = "hidden";
    ctx.click(() => { n.style.visibility = ""; n.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.25,.9,.3,1)" }); });
    return n;
  };
  const SICK = { s: "#c6e6a4", p: "#9fcf7a" };
  const GRAY = { X: "#8b93a6" };

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const normCdf = (z) => { // Abramowitz-Stegun
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  };
  const twoSidedP = (z) => 2 * (1 - normCdf(Math.abs(z)));

  /* a pixel canvas placed in the scene; w x h are drawing pixels, cw is the CSS width in cqw */
  function canvas(root, w, h, x, y, cw) {
    const c = E("canvas", "px");
    c.width = w; c.height = h;
    c.style.cssText = `left:${x}cqw;top:${y}cqw;width:${cw}cqw;height:auto;box-shadow:0 0 0 .3cqw #111a2b;`;
    root.append(c);
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.font = '700 12px "Lexend", sans-serif';
    g.textBaseline = "top";
    return g;
  }
  const dash = (g, x1, y1, x2, y2, col, on = 4, off = 3, w = 2) => {
    g.fillStyle = col;
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(len / (on + off));
    for (let i = 0; i <= n; i++) {
      const t = (i * (on + off)) / len, t2 = Math.min(1, (i * (on + off) + on) / len);
      const ax = x1 + (x2 - x1) * t, ay = y1 + (y2 - y1) * t, bx = x1 + (x2 - x1) * t2, by = y1 + (y2 - y1) * t2;
      g.fillRect(Math.min(ax, bx) | 0, Math.min(ay, by) | 0, Math.max(w, Math.abs(bx - ax)) | 0, Math.max(w, Math.abs(by - ay)) | 0);
    }
  };
  const C = { ink: "#111a2b", orange: "#e8a33d", blue: "#16325c", placebo: "#5f7a95", corn: "#e0a800", gray: "#a7a9b8", flag: "#e8434b", paper: "#f6f1e4", grid: "#e6dcc4", mid: "#6b5a3a" };

  /* ---------- simulations (seeded, so every run of the talk looks the same) ---------- */

  // regression to the mean: one reading over 160 to enroll, a second reading later with no treatment
  function bpGroup(seed) {
    const r = rng(seed), people = [];
    for (let i = 0; i < 72; i++) {
      const t = 140 + gauss(r) * 10;
      people.push({ m1: t + gauss(r) * 14, m2: t + gauss(r) * 14 });
    }
    const enrolled = people.filter((p) => p.m1 > 160);
    const mean = (a, k) => a.reduce((s, p) => s + p[k], 0) / a.length;
    return { people, enrolled, before: mean(enrolled, "m1"), after: mean(enrolled, "m2") };
  }
  function findBP(from) {
    for (let s = from; s < from + 5000; s++) {
      const G = bpGroup(s), d = G.before - G.after;
      if (G.enrolled.length >= 9 && G.enrolled.length <= 14 && d >= 16 && d <= 22 && G.people.every((p) => p.m1 > 108 && p.m1 < 198 && p.m2 > 108 && p.m2 < 198)) return G;
    }
    return bpGroup(from);
  }
  const BP = findBP(1), BP2 = findBP(9001);
  const bpDrop = Math.round(BP.before - BP.after), bpDrop2 = Math.round(BP2.before - BP2.after);

  // monthly peeking under the null: find a walk that dips past z = 1.96 around month 6-8,
  // never touches the O'Brien-Fleming boundary, and ends unremarkable
  const OBF_C = 2.05, LOOKS = 12;
  const obf = (k) => OBF_C * Math.sqrt(LOOKS / k);
  function findWalk() {
    for (let s = 1; s < 50000; s++) {
      const r = rng(s); let sum = 0; const z = [];
      for (let k = 1; k <= LOOKS; k++) { sum += gauss(r); z.push(sum / Math.sqrt(k)); }
      const first = z.findIndex((v) => v > 1.96);
      if (first < 5 || first > 7) continue;
      if (z.some((v, i) => v >= obf(i + 1) * 0.92)) continue;
      if (z[LOOKS - 1] > 0.9 || z[LOOKS - 1] < 0.2) continue;
      if (z.slice(0, first).some((v) => v > 1.5)) continue;
      return { z, stop: first };
    }
  }
  const WALK = findWalk();

  // 20 small trials of a sugar pill (true log RR = 0); publish the ones that "look good"
  function findTrials() {
    for (let s = 1; s < 50000; s++) {
      const r = rng(s), trials = [];
      for (let i = 0; i < 20; i++) {
        const n = Math.round(40 + Math.pow(r(), 2) * 560);
        const se = 2.2 / Math.sqrt(n);
        trials.push({ n, se, est: gauss(r) * se });
      }
      const pub = trials.filter((t) => t.est / t.se < -0.75);
      if (pub.length !== 6) continue;
      const w = pub.map((t) => 1 / t.se ** 2), W = w.reduce((a, b) => a + b, 0);
      const est = pub.reduce((a, t, i) => a + w[i] * t.est, 0) / W, se = Math.sqrt(1 / W);
      const p = twoSidedP(est / se);
      if (p > 0.0002) continue;
      // the empty corner: no published trial among the small, unfavorable ones
      const smallBad = trials.filter((t) => t.n < 200 && t.est > 0).length;
      if (smallBad < 4) continue;
      trials.forEach((t) => (t.pub = pub.includes(t)));
      return { trials, pub, pooled: { est, se, p } };
    }
  }
  const META = findTrials();

  /* ---------- shared scene pieces ---------- */
  function bg(root, cls) { root.append(E("div", "bg " + cls)); }
  function office(root) {
    bg(root, "bg-office");
    // window onto the Research Park cornfield
    const win = E("div", "", "left:50cqw;top:3cqw;width:26cqw;height:16cqw;background:linear-gradient(#f2c98a 0 45%,#ffcf3f 45% 55%,#4f9a3a 55%);box-shadow:0 0 0 .5cqw #111a2b, inset 0 0 0 .5cqw #e9e4f2;");
    root.append(win);
    const sun = E("div", "", "left:62cqw;top:6.5cqw;width:3cqw;height:3cqw;background:#fff1b8;");
    root.append(sun);
    for (let i = 0; i < 9; i++) root.append(E("div", "", `left:${51 + i * 2.8}cqw;top:12.5cqw;width:.6cqw;height:5.6cqw;background:#2f6b2a;`));
    root.append(E("div", "", "left:50cqw;top:10.6cqw;width:26cqw;height:.5cqw;background:#111a2b;"));
    root.append(E("div", "", "left:62.7cqw;top:3cqw;width:.5cqw;height:16cqw;background:#111a2b;"));
  }

  /* ---------- the tricks ---------- */
  const TRICKS = [];

  /* ONEDROP: Liz finds Phase II patients with her own test, positive if EITHER of two finger-pricks is positive.
     27 of 100 test positive; only 10 were truly sick. The 17 healthy "patients" all survive, so Ragus looks great. */
  const OD = (() => {
    const sick = [3, 14, 22, 37, 45, 58, 61, 76, 83, 97];
    const falsePos = [1, 8, 11, 19, 26, 30, 33, 41, 49, 52, 55, 64, 68, 70, 79, 87, 91];
    return { sick: new Set(sick), fp: new Set(falsePos), deadSick: new Set([22, 76]) };
  })();
  function onedropScene(root, ctx, reveal) {
    bg(root, "bg-board");
    // 1. the test
    const left = add(root, E("div", "panel", "width:33cqw;height:34cqw;"), 3, 4.5);
    left.append(E("h6", "", "", "1. THE ONEDROP TEST, 100 PEOPLE"));
    left.append(E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;top:2.6cqw;font-weight:800;font-size:1.2cqw;line-height:1.25;", "Positive if <span style='color:#b42318'>EITHER</span> test A <span style='color:#b42318'>OR</span> test B is positive"));
    const grid = E("div", "", "position:absolute;left:6.2cqw;right:6.2cqw;top:6.6cqw;display:grid;grid-template-columns:repeat(10,1fr);gap:.4cqw;");
    const litCells = [];
    for (let i = 0; i < 100; i++) {
      const pos = OD.sick.has(i) || OD.fp.has(i);
      let bgc = "#d6cfe0", ring = "";
      if (pos) { bgc = "#e8a33d"; ring = ",0 0 0 .3cqw #ffcf3f"; }
      if (reveal && OD.fp.has(i)) bgc = "#f6e7c8";
      const cell = E("div", "", `aspect-ratio:1;background:${bgc};box-shadow:inset 0 0 0 .2cqw #111a2b${ring};`);
      grid.append(cell);
      if (pos) litCells.push([cell, bgc, ring]);
    }
    left.append(grid);
    const cap = E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;bottom:1.2cqw;display:flex;gap:.8cqw;align-items:center;font-weight:800;font-size:1.45cqw;white-space:nowrap;");
    cap.innerHTML = reveal
      ? "<span style='display:inline-block;width:1.5cqw;height:1.5cqw;background:#e8a33d'></span>SICK 10 <span style='display:inline-block;width:1.5cqw;height:1.5cqw;margin-left:1cqw;background:#f6e7c8;box-shadow:inset 0 0 0 .2cqw #111a2b'></span>NEVER SICK 17"
      : "<span style='display:inline-block;width:1.5cqw;height:1.5cqw;background:#e8a33d;box-shadow:0 0 0 .25cqw #ffcf3f'></span>27 TEST POSITIVE";
    left.append(cap);
    if (ctx.anim && ctx.click) {
      litCells.forEach(([c]) => { c.style.background = "#d6cfe0"; c.style.boxShadow = "inset 0 0 0 .2cqw #111a2b"; });
      cap.style.visibility = "hidden";
      ctx.click(() => {
        litCells.forEach(([c, b, r], n) => { c.style.background = b; c.style.boxShadow = `inset 0 0 0 .2cqw #111a2b${r}`; c.animate([{ transform: "scale(.4)" }, { transform: "none" }], { duration: 300, delay: n * 25, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" }); });
        cap.style.visibility = "";
      });
    }
    add(root, E("div", "big", "font-size:3cqw;color:#ffcf3f;", "&#9654;"), 37.6, 19);
    // 2. the Phase II "trial": everyone positive gets Ragus
    const right = add(root, E("div", "panel", "width:39cqw;height:34cqw;"), 42, 4.5);
    right.append(E("h6", "", "", "2. PHASE II: ALL 27 TAKE RAGUS"));
    const ppl = E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;top:3.6cqw;display:grid;grid-template-columns:repeat(9,1fr);gap:.5cqw .2cqw;justify-items:center;");
    const order = [...OD.sick, ...OD.fp].sort((a, b) => a - b);
    order.forEach((id, n) => {
      const isFp = OD.fp.has(id), dead = OD.deadSick.has(id);
      const over = reveal && isFp ? { X: "#c9c2d6", s: "#f0e6ee" } : dead ? { X: "#e8a33d", s: "#c6e6a4", p: "#9fcf7a" } : { X: "#e8a33d" };
      const im = P("patient", 4.6, over);
      if (dead) im.style.opacity = ".35";
      ppl.append(im);
    });
    right.append(ppl);
    hideUntil(ctx, ppl, "translateX(-3cqw)");
    const res = E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;bottom:1.2cqw;display:flex;justify-content:space-between;align-items:baseline;font-weight:800;");
    res.innerHTML = reveal
      ? "<span style='font-size:1.5cqw'>TRULY SICK ALIVE</span><span class='big' style='font-size:2.6cqw'>8 / 10</span>"
      : "<span style='font-size:1.5cqw'>ALIVE AT 5 YEARS</span><span class='big' style='font-size:2.6cqw'>25 / 27 = 93%</span>";
    right.append(res);
    hideUntil(ctx, res, "scale(1.4)");
    if (reveal) {
      const strip = add(root, E("div", "", "left:3cqw;right:3cqw;top:39.3cqw;display:grid;grid-template-columns:1fr 1fr;gap:1cqw;font-weight:700;font-size:1.35cqw;"));
      strip.innerHTML = "<div style='background:#111a2b;color:#f3efe6;padding:.6cqw 1cqw;white-space:nowrap'>PARALLEL (A <b style='color:#ffcf3f'>OR</b> B): sens &#8593;, rules <b style='color:#ffcf3f'>OUT</b></div><div style='background:#111a2b;color:#f3efe6;padding:.6cqw 1cqw;white-space:nowrap'>SERIAL (A <b style='color:#ffcf3f'>AND</b> B): spec &#8593;, rules <b style='color:#ffcf3f'>IN</b></div>";
    }
  }
  TRICKS.push({
    key: "onedrop",
    title: "OneDrop",
    scheme: [{
      text: "Phase II needs patients. My <mark>OneDrop</mark> test finds plenty, and look how well they do!",
      build(root, ctx) { onedropScene(root, ctx, false); },
    }],
    q: "Why did 25 of the 27 OneDrop-positive patients survive?",
    choices: ["Calling it positive if EITHER test is positive labeled healthy people as patients", "Requiring BOTH tests to be positive missed the sickest patients", "Patients misremembered their symptoms", "Being watched made them healthier"],
    answer: 0,
    refs: [["Welch & Black 2010, Overdiagnosis in cancer (JNCI)", "https://doi.org/10.1093/jnci/djq099"]],
    slides: "Diagnostic testing deck: serial and parallel slides 58-62, screening biases 75-85. Clinical Trials deck: a new diagnostic test adds non-cases, slide 29",
    flag: "Parallel testing: false positives",
    flagBuild(root, ctx) { onedropScene(root, { ...ctx, anim: false }, true); },
    say: "Positive if <mark>either</mark> test is positive means more <mark>false positives</mark>: 17 of her 27 \"patients\" were never sick, so of course they survived.",
    bust: {
      broke: "Parallel testing filled the trial with false positives",
      fix: [
        "Parallel testing (positive if ANY test is +): sensitivity up, specificity down. Use it to rule OUT a serious, treatable disease (CK, CK-MB, troponin and EKG for MI).",
        "Serial testing (positive only if ALL are +): specificity up, sensitivity down. Use it to rule IN before risky treatment (blood test, then imaging, then biopsy).",
        "A new diagnostic test makes a disease look milder: it finds atypical cases and non-cases (false positives) and adds them to the denominator.",
        "Screening biases to know by name: lead-time (earlier diagnosis, same death), length-time (screening finds slow disease), volunteer bias. Judge screening by mortality, and it needs a stage shift.",
      ],
      memo: "Parallel rules out, serial rules in.",
      short: [],
      art: "onedrop",
    },
  });

  /* 2. AS GOOD AS ASPIRIN: an underpowered "no difference" sold as equivalence */
  TRICKS.push({
    key: "aspirin",
    title: "As good as aspirin",
    scheme: [{
      text: "Small pilot, no difference from aspirin. Ragus is <mark>just as good</mark>!",
      build(root, ctx) {
        bg(root, "bg-board");
        const card = add(root, E("div", "panel", "width:40cqw;height:23cqw;padding:3cqw 2.4cqw 2cqw;"), 4, 6);
        card.append(E("h6", "", "", "RAGUS VS ASPIRIN: n = 20"));
        card.innerHTML += `<table class="tbl" style="width:100%"><tr><th></th><th>STROKES</th><th>PATIENTS</th></tr>
          <tr><td>RAGUS</td><td>1</td><td>10</td></tr><tr><td>ASPIRIN</td><td>1</td><td>10</td></tr>
          <tr><td>p VALUE</td><td class="hl">1.0</td><td></td></tr></table>`;
        add(root, P("liz", 15), 50, 12);
        const st = add(root, E("div", "big", "font-size:2.4cqw;transform:rotate(-8deg);padding:1cqw 1.4cqw;box-shadow:0 0 0 .5cqw #e8a33d, inset 0 0 0 .5cqw #e8a33d;background:rgba(246,241,228,.85);", "AS GOOD AS ASPIRIN!"), 12, 28);
        if (ctx.anim && ctx.click) { st.style.visibility = "hidden"; ctx.click(() => { st.style.visibility = ""; st.animate([{ transform: "rotate(-8deg) scale(2.2)", opacity: 0 }, { transform: "rotate(-8deg) scale(1)", opacity: 1 }], { duration: 400, easing: "cubic-bezier(.25,.9,.3,1)" }); }); }
        if (ctx.step === "flag") {
          st.remove();
          const sims = add(root, E("div", "panel", "width:34cqw;height:30cqw;padding:3.2cqw 1.6cqw 1.6cqw;"), 47, 6);
          sims.append(E("h6", "", "", "IF ASPIRIN TRULY HALVED STROKES"));
          sims.append(E("div", "pixtext", "font-size:.8cqw;line-height:1.8;white-space:normal;margin-bottom:1.2cqw;", "10 TRIALS OF 20 PATIENTS WOULD SHOW IT:"));
          const row = E("div", "", "display:grid;grid-template-columns:repeat(5,1fr);gap:.8cqw;");
          for (let i = 0; i < 10; i++) {
            const hit = i === 2 || i === 7;
            row.append(E("div", "pixtext", `text-align:center;font-size:.8cqw;padding:1cqw 0;background:${hit ? "#e8a33d" : "#d8d2c2"};color:${hit ? "#fff" : "#6b5a3a"};`, hit ? "FOUND" : "MISS"));
          }
          sims.append(row);
          sims.append(E("div", "big", "font-size:1.8cqw;margin-top:1.6cqw;text-align:center;", "POWER &#8776; 20%"));
          root.querySelector("img.px").remove();
        }
      },
    }],
    q: "With only 20 patients and p = 1.0, why can't Liz call Ragus as good as aspirin?",
    choices: ["A false positive (type I error)", "Hand-picked patients (selection bias)", "Too few patients to detect a difference (low power)", "Regression to the mean"],
    answer: 2,
    refs: [["Button et al. 2013, Power failure (Nat Rev Neurosci)", "https://doi.org/10.1038/nrn3475"]],
    slides: "Survival and multiplicity deck: power slides 5-17",
    flag: "Underpowered (type II error)",
    say: "With 20 patients, even aspirin's real benefit would be missed about <mark>8 times out of 10</mark>. That's low power: \"no significant difference\" doesn't prove \"no difference.\"",
    bust: {
      broke: "An underpowered study (type II error)",
      fix: [
        "Power = 1 − β: the chance of finding a difference that really exists. β is the type II error rate.",
        "Rises with sample size, effect size and α. Falls with biological variability and measurement error.",
        "Plan it before the study (usually 80% or more) with the smallest effect worth finding. For a negative study, read the confidence interval.",
      ],
      memo: "No significant difference is not no difference.",
      short: ["Power = 1 − β: the chance to find a real difference", "Rises with n, effect size and α; falls with variability"],
      art: "paper",
    },
  });

  /* 3. RAGUS FANS: volunteer cohort, confounding */
  TRICKS.push({
    key: "fans",
    title: "Ragus fans",
    scheme: [{
      text: "Ragus already sells at Walgreeds, and my <mark>fans</mark> barely have heart attacks!",
      build(root, ctx) {
        bg(root, "bg-board");
        const L = add(root, E("div", "panel", "width:37cqw;height:12cqw;"), 3, 4);
        L.append(E("h6", "", "", "CHOSE RAGUS"));
        const R = add(root, E("div", "panel", "width:37cqw;height:12cqw;"), 44, 4);
        R.append(E("h6", "", "", "DIDN'T"));
        for (let i = 0; i < 7; i++) {
          const j = at(P("jogger", 6.4, { X: "#e8a33d" }), 2 + i * 4.8, 3.6); j.style.position = "absolute";
          if (ctx.anim) j.animate([{ transform: "translateY(0)" }, { transform: "translateY(-.8cqw)" }], { duration: 300, iterations: Infinity, direction: "alternate", easing: "cubic-bezier(.25,.9,.3,1)", delay: i * 60 });
          L.append(j);
          const c = at(P("patient", 6.4, GRAY), 2 + i * 4.8, 3.6); c.style.position = "absolute"; R.append(c);
        }
        const t = add(root, E("div", "panel", "width:58cqw;padding:2.6cqw 2cqw 1.4cqw;"), 3, 21);
        t.append(E("h6", "", "", "5-YEAR FOLLOW-UP"));
        t.innerHTML += `<table class="tbl" style="width:100%"><tr><th></th><th>HEART ATTACK</th><th>NONE</th><th>TOTAL</th><th>RISK</th></tr>
          <tr><td>CHOSE RAGUS</td><td>7</td><td>59</td><td>66</td><td>11%</td></tr>
          <tr><td>DIDN'T</td><td>18</td><td>46</td><td>64</td><td>28%</td></tr></table>`;
        const rr = add(root, E("div", "big", "font-size:2.6cqw;", "RR 0.38"), 64, 26);
        hideUntil(ctx, rr, "scale(2)");
        if (ctx.step === "flag") {
          rr.style.textDecoration = "line-through"; rr.style.opacity = ".45";
          add(root, E("div", "pixtext", "font-size:1cqw;color:#6b5a3a;", "COHORT"), 64, 23.6);
          add(root, E("div", "pixtext", "font-size:1cqw;color:#6b5a3a;", "RANDOMIZED"), 64, 31);
          const rct = add(root, E("div", "big", "font-size:2.6cqw;color:#3f9a44;", "RR 1.26"), 64, 33.2);
          pop(ctx, rct, 300, "scale(1.6)");
        }
      },
    }],
    q: "Ragus users had fewer heart attacks than non-users (RR 0.38). What's the most likely explanation?",
    choices: ["Ragus works better in men (effect modification)", "Users misremembered past use (recall bias)", "Healthier people chose Ragus (confounding)", "Earlier diagnosis (lead-time bias)"],
    answer: 2,
    refs: [["Corraini et al. 2017, Effect modification, interaction and mediation (Clin Epidemiol)", "https://doi.org/10.2147/CLEP.S129728"]],
    slides: "Risk, bias and confounding deck: volunteer bias 22-26, confounding 33-41, effect modification 42-44",
    flag: "Confounding (volunteer bias)",
    sayBy: "gayed",
    say: "“Suppose there are confounders that you don't even know exist. How can you take care of them? <mark>Randomization</mark>, in a large enough sample, will take care of them.”",
    // a short lesson from the intern before the next trick: confounding vs effect modification vs a real effect
    after: [
      { speaker: "inspector", text: "Each panel: a drug's heart-attack RR, then the same data split by a <mark>third variable</mark>. Ragus is on the left; aspirin, which really works, on the right. Which panel is which?",
        build(root, ctx) { stratify(root, ctx, false); } },
      { speaker: "inspector", text: "Read every panel the same way: compare the two groups to <mark>each other</mark> first, then to <mark>everyone together</mark>.",
        build(root, ctx) { stratify(root, ctx, true); } },
    ],
    bust: {
      broke: "Confounding by volunteer bias",
      fix: [
        "People who choose an exposure differ from people who don't. In the lecture's exercise-after-MI example, the cohort found RR 0.38 but the randomized trial found RR 1.26.",
        "A confounder is linked to the exposure, is a risk factor for the outcome on its own, and is not on the causal path (HDL between alcohol and heart disease is a mediator).",
        "Handle confounders by stratification, adjustment, restriction, matching, regression or randomization. Only randomization handles unknown confounders.",
        "Effect modification: the strata differ from each other (men 0.4, women 1.0). Report each stratum; don't adjust or pool.",
      ],
      memo: "Confounder: adjust. Effect modifier: report separately.",
      short: ["Randomize: balances known and unknown confounders", "Strata disagree: effect modifier. Agree but not crude: confounder"],
      art: "jogger",
    },
  });

  /* the stratify round: same idea three ways. Order is shuffled so the answer isn't the reading order. */
  const STRATA = [
    { split: "RAGUS, BY GYM HABIT", crude: 0.38, rows: [["GYM-GOERS", 1.0], ["NON-GYM", 1.0]], kind: "CONFOUNDING", col: "#e8434b",
      rule: "Both groups 1.0, but everyone together 0.38", say: "ADJUST FOR GYM HABIT" },
    { split: "ASPIRIN, BY GYM HABIT", crude: 0.75, rows: [["GYM-GOERS", 0.75], ["NON-GYM", 0.75]], kind: "REAL EFFECT", col: "#4f9a3a",
      rule: "Both groups match everyone together (0.75)", say: "NOTHING TO FIX" },
    { split: "ASPIRIN, BY SEX", crude: 0.8, rows: [["MEN", 0.6], ["WOMEN", 1.0]], kind: "EFFECT MODIFICATION", col: "#16325c",
      rule: "Men and women disagree (0.6 vs 1.0)", say: "REPORT MEN AND WOMEN SEPARATELY" },
  ];
  function stratify(root, ctx, reveal) {
    bg(root, "bg-board");
    const lo = Math.log(0.12), hi = Math.log(1.5);
    const X = (rr) => ((Math.log(rr) - lo) / (hi - lo)) * 100;
    STRATA.forEach((s, i) => {
      const box = add(root, E("div", "panel", "width:25.4cqw;height:24.6cqw;"), 2.6 + i * 27.2, 4);
      box.append(E("h6", "", "", "ABC"[i] + ": " + s.split));
      const plot = E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;top:3.4cqw;height:15.4cqw;");
      box.append(plot);
      // axis with RR = 1 marked as "no effect"
      plot.append(E("div", "", `position:absolute;left:${X(1)}%;top:0;bottom:2.2cqw;width:.3cqw;background:repeating-linear-gradient(#111a2b 0 .6cqw,transparent .6cqw 1cqw);`));
      plot.append(E("div", "pixtext", `position:absolute;left:${X(1)}%;bottom:0;transform:translateX(-50%);font-size:.95cqw;white-space:nowrap;`, "RR 1 = NO EFFECT"));
      plot.append(E("div", "pixtext", "position:absolute;left:0;bottom:0;font-size:.85cqw;color:#6b5a3a;", "&#8592; FEWER HEART ATTACKS"));
      plot.append(E("div", "", "position:absolute;left:0;right:0;bottom:2.2cqw;height:.3cqw;background:#111a2b;"));
      const rows = [["EVERYONE", s.crude, true]].concat(s.rows.map(([l, v]) => [l, v, false]));
      rows.forEach(([label, v, crude], r) => {
        const y = 1 + r * 4.2;
        plot.append(E("div", "pixtext", `position:absolute;left:0;top:${y}cqw;font-size:1cqw;color:${crude ? "#111a2b" : "#6b5a3a"};`, label));
        const dot = E("div", "", `position:absolute;left:${X(v)}%;top:${y - .3}cqw;width:1.8cqw;height:1.8cqw;transform:translateX(-50%);` +
          (crude ? "background:#fffdf6;box-shadow:inset 0 0 0 .4cqw #e8a33d;" : "background:#e8a33d;box-shadow:0 0 0 .25cqw #111a2b;"));
        plot.append(dot);
        const nearLine = v > 0.6 && v < 1; // keep the number off the dashed RR 1 line
        plot.append(E("div", "pixtext", `position:absolute;left:calc(${X(v)}% ${nearLine ? "- 4.6cqw" : "+ 1.4cqw"});top:${y - .1}cqw;font-size:1.1cqw;`, v.toFixed(2).replace(/0$/, "")));
        if (!crude && ctx.anim && !reveal) dot.animate([{ left: X(s.crude) + "%" }, { left: X(s.crude) + "%", offset: .35 }, { left: X(v) + "%" }], { duration: 1400, delay: 500 + i * 350, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" });
      });
      if (reveal) {
        const tag = E("div", "", `position:absolute;left:0;right:0;bottom:0;padding:.8cqw 1.2cqw;background:${s.col};color:#fff;`);
        tag.innerHTML = `<div style="font-size:1.55cqw;font-weight:800;line-height:1.1">${s.kind}</div><div style="font-size:1.25cqw;font-weight:600;line-height:1.25;margin-top:.5cqw">${s.rule}</div><div style="font-size:.95cqw;font-weight:800;letter-spacing:.06em;margin-top:.5cqw;opacity:.85">${s.say}</div>`;
        box.append(tag);
        box.style.height = "33cqw";
        pop(ctx, tag, 250 + i * 300);
      }
    });
  }

  /* 4. THE CLASS OF 1995: historical controls, Will Rogers */
  /* historical controls: Ragus patients now vs untreated patients from 1995 */
  function historicalScene(root, ctx, reveal) {
    bg(root, "bg-board");
    const panel = add(root, E("div", "panel", "width:60cqw;height:22cqw;"), 3, 5);
    panel.append(E("h6", "", "", "AVERAGE SURVIVAL"));
    [["RAGUS PATIENTS, 2026", 7.6, "#e8a33d"], ["NO RAGUS, 1995", 5.1, "#b09a72"]].forEach(([l, v, col], i) => {
      const y = 4 + i * 8.6;
      panel.append(at(E("div", "", "position:absolute;font-weight:800;font-size:1.5cqw;", l), 2.4, y));
      const bar = at(E("div", "", `position:absolute;height:3.2cqw;width:${v * 5.8}cqw;background:${col};box-shadow:inset 0 0 0 .3cqw #111a2b;`), 2.4, y + 2.4);
      panel.append(bar);
      panel.append(at(E("div", "", "position:absolute;font-weight:800;font-size:1.8cqw;", v + " years"), 3.6 + v * 5.8, y + 2.6));
    });
    const photo = add(root, E("div", "", "width:14cqw;height:16cqw;background:#d9c39a;box-shadow:0 0 0 .5cqw #fbf8f2, .6cqw .6cqw 0 .5cqw #111a2b;transform:rotate(5deg);display:flex;align-items:end;justify-content:center;gap:.4cqw;padding-bottom:1cqw;"), 67, 7);
    for (let i = 0; i < 3; i++) photo.append(P("patient", 5, { X: "#8a6a3a", s: "#e8d2a8", k: "#5a4630", e: "#5a4630", p: "#d9b48a" }));
    photo.append(at(E("div", "", "position:absolute;font-weight:800;font-size:1.1cqw;color:#5a4630;", "CARL FOUNDATION, 1995"), 1.2, 1));
    if (reveal) {
      const strip = add(root, E("div", "", "left:3cqw;right:3cqw;top:30cqw;display:grid;gap:.8cqw;"));
      strip.innerHTML = "<div style='font-weight:800;font-size:1.2cqw;letter-spacing:.06em;color:#5a4630'>CONTROL GROUPS, WORST TO BEST</div><div style='display:grid;grid-template-columns:repeat(4,1fr);gap:.8cqw;font-weight:800;font-size:1.35cqw;text-align:center'>"
        + [["HISTORICAL", "#e8434b", "#fff"], ["CONTEMPORANEOUS", "#e6dcc4", "#111a2b"], ["CONCURRENT", "#e6dcc4", "#111a2b"], ["RANDOMIZED", "#3f9a44", "#fff"]].map(([t, b, c]) => `<div style='background:${b};color:${c};padding:.8cqw'>${t}</div>`).join("") + "</div>";
      pop(ctx, strip, 200);
    }
  }

  function willRogers(root, ctx, moved, reveal) {
    bg(root, "bg-board");
    // top: why there is a new scanner. Theranope sells it, and it re-stages Liz's patients
    const why = add(root, E("div", "panel", "width:78cqw;height:9.6cqw;display:flex;align-items:center;gap:2cqw;padding:2.4cqw 2cqw 1cqw;"), 3, 3.4);
    why.append(E("h6", "", "", "THERANOPE HEARTSCAN"));
    why.append(P("onedrop", 5));
    why.append(E("div", "", "font-weight:700;font-size:1.6cqw;line-height:1.3;", "A new, more sensitive scan finds small heart damage the old scans missed. Liz re-stages all her Phase II patients with it."));
    // bottom: the same patients by stage, before and after a better scanner (Will Rogers)
    const towns = [add(root, E("div", "panel", "width:33cqw;height:20cqw;"), 3, 15.6), add(root, E("div", "panel", "width:33cqw;height:20cqw;"), 48, 15.6)];
    towns[0].append(E("h6", "", "", "STAGE I"));
    towns[1].append(E("h6", "", "", "STAGE II"));
    const avgs = towns.map((t) => { const a = E("div", "", "position:absolute;right:1.2cqw;top:1.6cqw;display:grid;justify-items:end;font-weight:800;font-size:1cqw;color:#6b5a3a;", "AVG SURVIVAL<b class='big' style='font-size:2.2cqw'></b>"); t.append(a); return a.querySelector("b"); });
    const ct = add(root, E("div", "", "transform:translateX(-50%);display:grid;place-items:center;padding:.7cqw .9cqw;background:#e8a33d;color:#111a2b;font-weight:800;font-size:1.05cqw;line-height:1.25;text-align:center;box-shadow:0 0 0 .25cqw #111a2b;", "HEART<br>SCAN"), 42, 19.5);
    const arrow = add(root, E("div", "", "transform:translateX(-50%);font-size:2.4cqw;line-height:1;color:#e0a800;", "&#9654;"), 42, 25.5);
    const pts = [9, 8, 8, 7, 6, 3].map((y) => ({ y, st: 0, mover: y === 3 })).concat([4, 3, 2, 2, 1].map((y) => ({ y, st: 1 })));
    pts.forEach((p) => {
      p.el = E("div", "", "position:absolute;display:grid;justify-items:center;gap:.2cqw;transition:left 1.1s cubic-bezier(.4,0,.2,1),top 1.1s cubic-bezier(.4,0,.2,1);");
      p.imgs = [P("patient", 3.9, p.mover ? { X: "#ffcf3f", ...SICK } : { X: "#ffcf3f" }), P("patient", 3.9, p.mover ? { X: "#e8a33d", ...SICK } : { X: "#e8a33d" })];
      p.el.append(p.imgs[p.st], E("span", "", "font-weight:800;font-size:.9cqw;", p.y + " y"));
      root.append(p.el);
    });
    const layout = () => {
      [0, 1].forEach((st) => {
        const list = pts.filter((p) => p.st === st).sort((a, b) => b.y - a.y);
        list.forEach((p, k) => {
          p.el.style.left = (st ? 50 : 5) + (k % 4) * 5.4 + "cqw";
          p.el.style.top = 21.4 + ((k / 4) | 0) * 6.6 + "cqw";
          if (p.el.firstChild !== p.imgs[st]) p.el.replaceChild(p.imgs[st], p.el.firstChild);
        });
        const a = list.reduce((s, p) => s + p.y, 0) / list.length;
        avgs[st].textContent = a.toFixed(1) + " y";
      });
    };
    layout();
    if (moved) {
      const go = () => { pts.find((p) => p.mover).st = 1; layout(); avgs.forEach((b) => b.animate([{ transform: "scale(1.4)" }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.25,.9,.3,1)" })); };
      if (ctx.anim) { onClick(ctx, go); arrow.classList.add("bob"); } else { pts.forEach((p) => (p.el.style.transition = "none")); go(); }
    }
    // revealed after the answer: everyone together did not change
    if (reveal) {
      const all = add(root, E("div", "", "left:3cqw;width:78cqw;top:37cqw;padding:.7cqw 1.4cqw;background:#111a2b;color:#f3efe6;display:flex;align-items:center;gap:1.4cqw;font-weight:800;font-size:1.5cqw;"));
      all.innerHTML = "<span>ALL 11 PATIENTS TOGETHER</span><span style='color:#ffcf3f'>4.8 y before, 4.8 y after</span><span style='margin-left:auto;font-size:1.15cqw;letter-spacing:.08em;background:#e8434b;padding:.45cqw .8cqw'>UNCHANGED</span>";
      pop(ctx, all, 300);
    }
    return { ct, arrow };
  }
  TRICKS.push({
    key: "1995",
    title: "The class of 1995",
    scheme: [{
      text: "Who needs a placebo group? Ragus patients live <mark>2.5 years longer</mark> than patients from 1995!",
      build(root, ctx) { historicalScene(root, ctx, false); },
    }],
    q: "Ragus patients in 2026 lived 2.5 years longer than untreated patients from 1995. Why isn't that proof Ragus works?",
    choices: ["Allocation concealment was broken", "Survival improves over time anyway (historical controls)", "The Hawthorne effect", "Regression to the mean"],
    answer: 1,
    refs: [["Sacks et al. 1982, Randomized versus historical controls (Am J Med)", "https://doi.org/10.1016/0002-9343(82)90815-4"]],
    slides: "Clinical Trials and Meta-analysis deck: control groups slide 5, historical CABG trials 14, prognosis over time 27-31",
    flag: "Historical controls",
    after: [
      { speaker: "gayed", text: "“If you want to get the best care, enroll yourself in a clinical trial, but make sure you're in the <mark>control group</mark>.” At Hawthorne, “<mark>being under observation</mark> was the trick, it was not the lighting.”",
        build(root, ctx) { controlsDoWell(root, ctx); } },
    ],
    sayBy: "gayed",
    say: "“Prognosis gets better with time without you doing anything. But then <mark>don't use historical controls</mark>.”",
    flagBuild(root, ctx) { historicalScene(root, { ...ctx, anim: false }, true); },
    bust: {
      broke: "Historical controls",
      fix: [
        "Control groups, worst to best: historical, contemporaneous (same time, different place), concurrent (same time and place, not randomized), randomized.",
        "Early CABG studies with historical controls cut mortality in half; randomized trials then found surgery no better than medical treatment.",
        "Prognosis improves over time anyway: better care, and referral centers, publicity, awareness and new diagnostic tests add milder cases to the denominator.",
      ],
      memo: "Same time, same place, randomized.",
      short: [],
      art: "patient",
    },
  });

  /* STAGE BY STAGE: Theranope's own scanner re-stages patients (Will Rogers) */
  TRICKS.push({
    key: "stages",
    title: "Stage by stage",
    scheme: [{
      text: "Theranope's new <mark>HeartScan</mark> re-staged my patients, and survival went up in <mark>every stage</mark>!",
      build(root, ctx) { willRogers(root, ctx, true, false); },
    }],
    q: "After Theranope's HeartScan re-staged patients, average survival rose in both stages. What explains it?",
    choices: ["Lead-time bias", "Confounding", "Stage migration (the Will Rogers effect)", "Publication bias"],
    answer: 2,
    refs: [["Feinstein et al. 1985, The Will Rogers phenomenon (NEJM)", "https://doi.org/10.1056/NEJM198506203122504"]],
    slides: "Clinical Trials and Meta-analysis deck: stage migration (Will Rogers) slides 32-35",
    flag: "Will Rogers effect (stage migration)",
    sayBy: "gayed",
    say: "“Improvement in every stage, but the overall survival stayed exactly the same: <mark>stage migration bias</mark>.” “When some Okies moved from Oklahoma to California, they improved the average IQ in <mark>both states</mark>.”",
    flagBuild(root, ctx) { willRogers(root, { ...ctx, anim: false }, true, true); },
    bust: {
      broke: "The Will Rogers effect (stage migration)",
      fix: [
        "Better imaging moves the sickest patients of each stage up to the next stage. Every stage's average improves.",
        "Nobody lived longer: survival of all patients together is unchanged.",
        "The exam clue: improvement in every stage, but overall survival stayed exactly the same.",
      ],
      memo: "Every stage better, overall the same: Will Rogers.",
      short: [],
      art: "patient",
    },
  });

  /* 5. THE NURSE: allocation concealment */
  function nurseScene(root, ctx, flag) {
    bg(root, "bg-hospital");
    const blk = add(root, E("div", "panel", "width:53cqw;height:15.5cqw;"), 3, 3.5);
    blk.append(E("h6", "", "", "ONE BLOCK: 3 RAGUS + 3 PLACEBO"));
    const env = E("div", "", "position:absolute;left:1.6cqw;top:3.4cqw;display:flex;gap:1.1cqw;align-items:end;");
    blk.append(env);
    "RPRPR?".split("").forEach((v, i) => {
      const d = E("div", "", "display:grid;justify-items:center;gap:.5cqw;");
      d.append(v === "?" ? P("envelope", 4) : P("envOpen", 4, { X: v === "R" ? "#e8a33d" : "#a7b0bd" }));
      d.append(E("span", "", `font-weight:800;font-size:1.25cqw;${v === "?" ? "color:#b42318" : ""}`, v === "?" ? "NEXT ?" : v === "R" ? "Ragus" : "Placebo"));
      if (v === "?") d.classList.add("bob");
      env.append(d);
      pop(ctx, d, i * 160);
    });
    add(root, P("student", 10, Sprite.CREW[1]), 59, 8.5);
    const th = add(root, E("div", "bubble", "", "...SO THE NEXT<br>ONE IS PLACEBO!"), 64, 1.5);
    hideUntil(ctx, th);
    add(root, E("div", "chip", "background:#e8a33d;", "RAGUS ARM"), 4, 22.5);
    add(root, E("div", "chip", "background:#a7b0bd;", "PLACEBO ARM"), 38, 22.5);
    const r = add(root, E("div", "", "display:flex;gap:.6cqw;align-items:end;"), 4, 25.5);
    const pl = add(root, E("div", "", "display:flex;gap:.6cqw;align-items:end;"), 38, 25.5);
    for (let i = 0; i < 5; i++) r.append(P("patient", 4.6, { X: "#e8a33d" }));
    for (let i = 0; i < 4; i++) pl.append(P("patient", 4.6, { X: "#a7b0bd" }));
    const sick = E("div", "", "position:relative;");
    sick.append(P("patient", 4.6, { X: "#a7b0bd", ...SICK }));
    const sw = P("sweat", 1.6); sw.style.cssText += "position:absolute;right:-.8cqw;top:0;"; sick.append(sw);
    pl.append(sick);
    if (ctx.anim && ctx.click) { sick.style.visibility = "hidden"; ctx.click(() => { sick.style.visibility = ""; sick.animate([{ transform: "translateX(-30cqw)" }, { transform: "none" }], { duration: 1400, easing: "cubic-bezier(.25,.9,.3,1)" }); }); }
    if (flag) {
      const t1 = add(root, E("div", "panel", "width:30cqw;padding:2.6cqw 1.6cqw 1.2cqw;"), 52, 22);
      t1.append(E("h6", "", "", "TABLE 1: SEVERE AT START"));
      t1.innerHTML += `<table class="tbl" style="width:100%"><tr><td>RAGUS</td><td>12%</td></tr><tr><td>PLACEBO</td><td class="hl">31%</td></tr></table>`;
      pop(ctx, t1, 300);
    }
  }
  TRICKS.push({
    key: "nurse",
    title: "The nurse",
    scheme: [{
      text: "Nurse, send the <mark>sickest one</mark> in next.",
      build(root, ctx) { nurseScene(root, ctx, false); },
    }],
    q: "Staff could see the block, and the nurse sent the sickest patient into the placebo slot. What did that break?",
    choices: ["Blinding", "Allocation concealment", "Intention to treat", "External validity"],
    answer: 1,
    refs: [["Schulz et al. 1995, Empirical evidence of bias (JAMA)", "https://doi.org/10.1001/jama.1995.03520290060030"]],
    slides: "Clinical Trials and Meta-analysis deck: randomization and blocking 6-7, allocation concealment 8-11, Table 1 slide 13",
    flag: "Allocation concealment",
    sayBy: "gayed",
    say: "“The person enrolling subjects should <mark>not know what this patient will get</mark> if they enroll.” Replace only “personnel who come in contact with the subjects <mark>prior to randomization</mark>.”",
    flagBuild(root, ctx) { nurseScene(root, ctx, true); },
    bust: {
      broke: "Allocation concealment",
      fix: [
        "Allocation concealment: whoever enrolls patients must not be able to predict the next assignment, or they will choose who gets enrolled.",
        "Adequate methods: central or phone randomization, sequentially numbered opaque sealed envelopes, sealed envelopes from a closed bag, numbered or coded bottles.",
        "Blocking (6 slots, 3 active, like a six-slot candy tray) keeps arms equal within each center. If the block size leaks: randomize block sizes, use larger blocks, blind more.",
        "To stop the damage, replace only staff who meet subjects before randomization. Concealment is about before; blinding is about after.",
      ],
      memo: "Concealment protects before randomization; blinding, after.",
      short: ["Central randomization, sealed opaque numbered envelopes", "Random block sizes, then check Table 1"],
      art: "envelope",
    },
  });

  /* 6. HIGH PRESSURE: regression to the mean */
  function bpChart(root, ctx, groups) {
    bg(root, "bg-board");
    const W = 440, H = 216, x0 = 46, y0 = 14, pw = W - x0 - 12, ph = H - y0 - 28;
    const g = canvas(root, W, H, 3, 3, 66);
    const y = (bp) => y0 + ph * (1 - (bp - 110) / 90);
    const draw = (t) => {
      g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
      g.fillStyle = C.ink;
      g.fillRect(x0, y0, 2, ph); g.fillRect(x0, y0 + ph, pw, 2);
      [120, 140, 160, 180, 200].forEach((v) => { g.fillStyle = C.grid; g.fillRect(x0 + 2, y(v), pw, 1); g.fillStyle = C.mid; g.fillText(String(v), 8, y(v) - 4); });
      g.fillStyle = C.mid; g.fillText("BP", 12, 2);
      dash(g, x0, y(160), x0 + pw, y(160), C.corn, 6, 4, 2);
      groups.forEach((G, gi) => {
        const off = gi * (pw / groups.length), span = pw / groups.length;
        const col = gi ? C.placebo : C.orange;
        if (groups.length > 1) { g.fillStyle = col; g.fillText(gi ? "PLACEBO" : "RAGUS", x0 + off + 10, H - 18); }
        G.people.forEach((p, i) => {
          const x = (x0 + off + 8 + (i / G.people.length) * (span - 16)) | 0;
          const enrolled = p.m1 > 160;
          if (!enrolled) { g.fillStyle = "#d6cfbf"; g.fillRect(x, y(p.m1) | 0, 4, 4); return; }
          const v = p.m1 + (p.m2 - p.m1) * t;
          if (t > 0) { // ghost of the first reading
            g.fillStyle = col; const gy = y(p.m1) | 0;
            g.fillRect(x, gy, 4, 1); g.fillRect(x, gy + 3, 4, 1); g.fillRect(x, gy, 1, 4); g.fillRect(x + 3, gy, 1, 4);
            g.fillStyle = "#e6dcc4"; g.fillRect(x + 1, (Math.min(y(p.m1), y(v)) + 4) | 0, 2, Math.max(0, Math.abs(y(v) - y(p.m1)) - 4) | 0);
          }
          g.fillStyle = col; g.fillRect(x - 1, (y(v) | 0) - 1, 6, 6);
          g.fillStyle = C.ink; g.fillRect(x - 1, (y(v) | 0) + 5, 6, 1);
        });
        if (t > 0) { dash(g, x0 + off + 4, y(G.before), x0 + off + span - 4, y(G.before), col, 2, 4, 2); g.fillStyle = col; g.fillText("1ST " + Math.round(G.before), x0 + off + span - 72, y(G.before) - 11); }
        const m = G.before + (G.after - G.before) * t;
        dash(g, x0 + off + 4, y(m), x0 + off + span - 4, y(m), gi ? C.blue : C.ink, 6, 2, 2);
        g.fillStyle = gi ? C.blue : C.ink;
        g.fillText((t > 0 ? "2ND " : "AVG ") + Math.round(m), x0 + off + span - 72, y(m) + 5);
      });
      g.fillStyle = C.paper; g.fillRect(x0 + 4, y(200) + 2, 132, 12);
      g.fillStyle = C.corn; g.fillText("ENROLL IF > 160", x0 + 6, y(200) + 4);
      g.fillRect(x0 + 6, y(200) + 14, 120, 1);
    };
    if (ctx.anim) {
      draw(0);
      let k = 0;
      const step = () => { k++; draw(k / 6); if (k < 6) ctx.later(220, step); };
      onClick(ctx, step);
    } else draw(1);
    return g;
  }
  TRICKS.push({
    key: "pressure",
    title: "High pressure",
    scheme: [{
      text: "One week of Ragus and <mark>look at that drop</mark>!",
      build(root, ctx) {
        bpChart(root, ctx, [BP]);
        add(root, P("liz", 13), 71, 14);
      },
    }],
    q: `Patients enrolled after one reading over 160 dropped ${bpDrop} points, with no control group. Why?`,
    choices: ["Older patients were enrolled", "Extreme first readings drift back down on their own", "Only good results were published", "Slow disease was over-detected"],
    answer: 1,
    refs: [["Barnett et al. 2005, Regression to the mean (Int J Epidemiol)", "https://doi.org/10.1093/ije/dyh299"], ["McCambridge et al. 2014, Systematic review of the Hawthorne effect (J Clin Epidemiol)", "https://doi.org/10.1016/j.jclinepi.2013.08.015"]],
    slides: "Clinical Trials and Meta-analysis deck: why controls do well 15-26",
    flag: "Regression to the mean",
    sayBy: "gayed",
    say: "“Exceptionally high values, when repeated, on the average go back <mark>towards the mean</mark>.” That's why “they do something called the <mark>run-in period</mark>: you bring him back in to see if it's still eligible.”",
    flagBuild(root, ctx) {
      bpChart(root, { ...ctx, anim: false }, [BP, BP2]);
      add(root, P("liz", 13), 71, 14);
    },
    bust: {
      broke: "Regression to the mean, with no control group",
      fix: [
        "People picked for one extreme value drift back toward the mean when retested: the sophomore slump, the Air Force landing-feedback study, the yearly 'most dangerous intersections' list.",
        "Trials recheck eligibility before randomizing (a run-in period) and compare to a concurrent control group.",
        "Controls do well because of Volunteerism, Eligibility, Placebo (and nocebo), Hawthorne and Regression to the mean.",
      ],
      memo: "Recheck before enrolling (run-in); keep a control group.",
      short: ["Extreme first readings drift back on their own", "Recheck before enrolling (run-in) and keep a control group"],
      art: "heart",
    },
  });

  /* why controls do so well: five letters, one icon each */
  function controlsDoWell(root, ctx) {
    bg(root, "bg-board");
    const items = [
      ["V", "Volunteerism", "health-conscious people sign up"],
      ["E", "Eligibility", "strict criteria pick healthier patients"],
      ["P", "Placebo", "can do almost anything (and nocebo)"],
      ["H", "Hawthorne", "being watched improves results"],
      ["R", "Regression", "extreme values drift back"],
    ];
    const row = add(root, E("div", "", "left:3cqw;right:3cqw;top:3cqw;display:grid;grid-template-columns:repeat(5,1fr);gap:1cqw;"));
    items.forEach(([l, w, d], i) => {
      const c = E("div", "panel", "height:33cqw;padding:2.4cqw 1.2cqw 1.2cqw;display:grid;grid-template-rows:12cqw auto auto;align-content:start;justify-items:center;text-align:center;gap:1cqw;");
      const art = E("div", "", "display:grid;place-items:center;height:9cqw;");
      if (i === 0) art.append(P("jogger", 7.5, { X: "#e8a33d" }));
      if (i === 1) art.append(P("paper", 7));
      if (i === 2) art.append(P("pill", 4.5));
      if (i === 3) { // Western Electric's Hawthorne Works tower, Cicero IL
        const f = E("div", "", "position:relative;width:9cqw;height:8cqw;");
        f.innerHTML = "<div style='position:absolute;left:0;right:0;bottom:0;height:3.6cqw;background:#8a5a32;box-shadow:0 0 0 .25cqw #111a2b'></div><div style='position:absolute;left:3.4cqw;width:2.2cqw;bottom:3.6cqw;height:4cqw;background:#a86a3a;box-shadow:0 0 0 .25cqw #111a2b'></div><div style='position:absolute;left:3.7cqw;width:1.6cqw;bottom:7.6cqw;height:.8cqw;background:#5a3a1a'></div><div style='position:absolute;left:.8cqw;bottom:1cqw;width:1.2cqw;height:1.2cqw;background:#ffcf3f'></div><div style='position:absolute;left:6.8cqw;bottom:1cqw;width:1.2cqw;height:1.2cqw;background:#ffcf3f'></div>";
        art.append(f);
      }
      if (i === 4) { // a bell curve with the top tail pulled back
        const g = E("canvas", "px"); g.width = 60; g.height = 34; g.style.cssText = "width:9cqw;height:auto;";
        const x = g.getContext("2d");
        for (let k = 0; k < 60; k++) { const h = Math.round(28 * Math.exp(-((k - 30) ** 2) / 130)); x.fillStyle = k > 46 ? "#e8a33d" : "#c8bfa6"; x.fillRect(k, 32 - h, 1, h); }
        x.fillStyle = "#111a2b"; x.fillRect(0, 32, 60, 2);
        art.append(g);
      }
      c.append(art);
      c.append(E("div", "", "font-size:1.9cqw;font-weight:800;line-height:1.1;", w));
      c.append(E("div", "", "font-size:1.45cqw;line-height:1.3;color:#5d5679;", d));
      row.append(c);
      pop(ctx, c, 150 + i * 220);
    });
  }

  /* 7. MOVING THE GOALPOSTS */
  TRICKS.push({
    key: "goalposts",
    title: "Moving the goalposts",
    scheme: [{
      text: "Same trial, <mark>better scoreboard</mark>.",
      build(root, ctx) {
        bg(root, "bg-board");
        const cards = [
          ["OPEN LABEL", "Everyone knew they got Ragus. They FEEL better!", "patient", { X: "#e8a33d" }],
          ["COMPOSITE", "“Heart events” down 30%! (Counts death, stroke, OR any unplanned hospital visit.)", "heart", {}],
          ["RESPONDERS", "28% responded. We only show those 28%.", "jogger", { X: "#e8a33d" }],
        ];
        cards.forEach(([h, b, icon, over], i) => {
          const c = add(root, E("div", "panel", "width:24.6cqw;height:32cqw;padding:3.2cqw 1.8cqw 1.4cqw;"), 3 + i * 27, 5);
          c.append(E("h6", "", "", h));
          c.append(E("p", "", "margin:0;font-size:2.1cqw;font-weight:600;line-height:1.25;", b));
          const ic = P(icon, 9, over); ic.style.cssText += "position:absolute;left:50%;bottom:2cqw;transform:translateX(-50%);"; c.append(ic);
          if (i > 0) hideUntil(ctx, c, "rotate(-6deg) scale(1.3)");
        });
      },
    }],
    q: "What's wrong with how Liz measured success on these three cards?",
    choices: ["No blinding, a padded composite, and responders with no comparison", "Too few patients (low power)", "Too many looks at the data", "Stage migration"],
    answer: 0,
    refs: [["Ferreira-Gonzalez et al. 2007, Problems with composite end points (BMJ)", "https://doi.org/10.1136/bmj.39136.682083.AE"]],
    slides: "Clinical Trials and Meta-analysis deck: blinding 38, endpoints 39-41, responders 50",
    flag: "Unblinded, padded endpoints",
    sayBy: "gayed",
    say: "“If it's pain, quality of life, <mark>blinding</mark> becomes way, way more important.” “Is cardiovascular death the same as an uncomplicated MI? Of course not.” “Percent of <mark>responders</mark>? Be very, very wary.”",
    bust: {
      broke: "Unblinded, soft endpoints, cherry-picked responders",
      fix: [
        "Single blind is usually the patient. Most important is a blinded outcome assessor, especially for subjective outcomes. The opposite of blind is open label.",
        "Double dummy: when treatments look different (aspirin vs warfarin), everyone gets one real and one fake, fake INR adjustments included.",
        "Surrogate endpoints (BP, cholesterol, HbA1c) are fine only once they're proven to track real outcomes.",
        "Composite endpoints weigh every piece equally. Check each one: in the lecture's example only unplanned hospitalizations differed. And for 'responders': compared to what?",
      ],
      memo: "Blind the assessor. Check each piece of a composite.",
      short: ["Blind patients and assessors (double dummy if needed)", "Surrogates and composites mislead; responders vs what?"],
      art: "pill",
    },
  });

  /* 8. THE DROPOUTS: ITT */
  function dropScene(root, ctx, worst) {
    bg(root, "bg-board");
    const arms = [["RAGUS", "#e8a33d"], ["PLACEBO", "#a7b0bd"]];
    arms.forEach(([n, col], a) => {
      const box = add(root, E("div", "panel", "width:24cqw;height:17.6cqw;"), 3 + a * 27, 3.6);
      box.append(E("h6", "", "", n));
      for (let i = 0; i < 12; i++) {
        const quit = i >= 10;
        const im = at(P("patient", 4.2, quit ? GRAY : { X: col }), 1.4 + (i % 6) * 3.7, 2.6 + ((i / 6) | 0) * 6.4);
        im.style.position = "absolute";
        box.append(im);
        if (quit) {
          const label = at(E("div", "pixtext", "position:absolute;font-size:.7cqw;color:#e8434b;", "QUIT"), 1.2 + (i % 6) * 3.7, 8.8 + ((i / 6) | 0) * 6.4);
          box.append(label);
          if (ctx.anim && ctx.click) { label.style.visibility = "hidden"; ctx.click(() => { label.style.visibility = ""; im.animate([{ opacity: 1 }, { opacity: .15 }], { duration: 600, easing: "cubic-bezier(.25,.9,.3,1)", fill: "both" }); }); } else im.style.opacity = .15;
        }
      }
    });
    const t = add(root, E("div", "panel", "width:76cqw;padding:2.6cqw 2cqw 1.2cqw;"), 3, 23);
    t.append(E("h6", "", "", "RESULTS"));
    t.innerHTML += `<table class="tbl" style="width:100%">
      <tr><th></th><th>RANDOMIZED</th><th>LOST</th><th>IMPROVED</th><th>RAGUS</th><th>PLACEBO</th><th>p</th></tr>
      <tr><td>DROP THE QUITTERS</td><td>1224 / 1219</td><td>205 / 198</td><td>605 / 234</td><td class="hl">59%</td><td>23%</td><td class="hl">0.001</td></tr>
      ${worst ? `<tr><td style="color:#e8434b">WORST CASE</td><td>1224 / 1219</td><td>count all</td><td>605 / 432</td><td>49%</td><td>35%</td><td>0.04</td></tr>` : ""}
    </table>`;
    add(root, P("liz", 15), 62, 3);
  }
  TRICKS.push({
    key: "dropouts",
    title: "The dropouts",
    scheme: [{
      text: "Quitters <mark>don't count</mark>. Look at those numbers!",
      build(root, ctx) { dropScene(root, ctx, false); },
    }],
    q: "205 Ragus patients quit and were dropped from the analysis. What should Liz have done?",
    choices: ["Analyze only patients who finished (per protocol)", "Analyze patients by the drug they actually took", "Drop the same number from the placebo arm", "Analyze everyone in the arm they were randomized to"],
    answer: 3,
    refs: [["Coronary Drug Project 1980, adherence and mortality (NEJM)", "https://doi.org/10.1056/NEJM198010303031804"], ["Gupta 2011, Intention-to-treat concept: a review (Perspect Clin Res)", "https://doi.org/10.4103/2229-3485.83221"]],
    slides: "Clinical Trials and Meta-analysis deck: loss to follow-up 42-43, intention to treat 44-49",
    flag: "Dropped patients: use ITT",
    sayBy: "gayed",
    say: "“Keep them in the group they're randomized to. <mark>Once randomized, always analyzed.</mark>” “Compliant people are <mark>intrinsically different</mark>, including compliance with placebo.”",
    flagBuild(root, ctx) { dropScene(root, ctx, true); },
    bust: {
      broke: "Dropping patients after randomization",
      fix: [
        "Intention to treat: analyze everyone in the arm they were randomized to, even if they quit or switch. The denominator stays the same.",
        "It keeps the benefit of randomization and measures effectiveness (does it work when prescribed?), not just efficacy (does it work when taken?).",
        "Coronary Drug Project: clofibrate takers with good adherence had 15% mortality vs 24% for poor adherers, and good placebo adherers did better too. Adherers are different people.",
        "Lost to follow-up: compare their baseline data, chase a subgroup, and run the worst case (here 49% vs 35%, still p = 0.04).",
      ],
      memo: "Once randomized, always analyzed.",
      short: ["Intention to treat: analyze all as randomized", "Worst case still matters: 49% vs 35%, p = .04"],
      art: "student",
    },
  });

  /* 9. PEEKING: multiplicity, O'Brien-Fleming */
  function walkChart(root, ctx, showObf) {
    bg(root, "bg-board");
    const W = 440, H = 216, x0 = 40, y0 = 12, pw = W - x0 - 16, ph = H - y0 - 30;
    const g = canvas(root, W, H, 3, 3, 62);
    const X = (k) => x0 + (k / LOOKS) * pw;
    const Y = (z) => y0 + ph * (1 - (Math.min(4.2, Math.max(-1.2, z)) + 1.2) / 5.4);
    const base = () => {
      g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
      g.fillStyle = C.ink; g.fillRect(x0, y0, 2, ph); g.fillRect(x0, Y(0), pw, 2);
      for (let k = 1; k <= LOOKS; k++) { g.fillStyle = C.mid; g.fillText(String(k), X(k) - (k > 9 ? 8 : 4), y0 + ph + 8); }
      g.fillText("MONTH", x0 + pw / 2 - 20, H - 10);
      g.fillText("Z", 14, y0);
      dash(g, x0, Y(1.96), x0 + pw, Y(1.96), C.corn, 6, 4, 2);
      g.fillStyle = C.corn; g.fillText("p = .05", x0 + 6, Y(1.96) - 12);
      if (showObf) {
        for (let k = 1; k <= LOOKS; k++) {
          const a = [X(k - 1 || 1), Y(obf(Math.max(1, k - 1)))], b = [X(k), Y(obf(k))];
          if (k > 1) dash(g, a[0], a[1], b[0], b[1], C.flag, 4, 3, 3);
        }
        g.fillStyle = C.flag; g.fillText("O'BRIEN-FLEMING", X(3.4), Y(3.9));
      }
    };
    const line = (upto, col) => {
      let px = X(0), py = Y(0);
      for (let k = 1; k <= upto; k++) {
        const nx = X(k), ny = Y(WALK.z[k - 1]);
        const steps = 16;
        for (let s = 0; s <= steps; s++) { g.fillStyle = col; g.fillRect((px + (nx - px) * s / steps) | 0, (py + (ny - py) * s / steps) | 0, 3, 3); }
        g.fillRect(nx - 3, ny - 3, 7, 7);
        px = nx; py = ny;
      }
    };
    const stopK = WALK.stop + 1;
    if (ctx.anim && !showObf) {
      let k = 0;
      const tick = () => { k++; base(); line(k, C.blue); if (k < stopK) ctx.later(260, tick); else stamp(); };
      base(); onClick(ctx, tick);
    } else {
      base();
      if (showObf) { g.globalAlpha = .35; line(LOOKS, C.blue); g.globalAlpha = 1; }
      line(stopK, C.blue);
      if (!showObf) stamp(true);
    }
    function stamp(instant) {
      const s = add(root, E("div", "big", "font-size:1.7cqw;transform:rotate(-6deg);padding:.8cqw 1.1cqw;box-shadow:0 0 0 .4cqw #e8a33d, inset 0 0 0 .4cqw #e8a33d;background:rgba(246,241,228,.9);", `STOP! IT WORKS!<br><span style="font-size:1cqw">MONTH ${stopK}, p = ${twoSidedP(WALK.z[WALK.stop]).toFixed(3)}</span>`), 34, 5);
      if (!instant) s.animate([{ transform: "rotate(-6deg) scale(2)", opacity: 0 }, { transform: "rotate(-6deg) scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.25,.9,.3,1)" });
    }
    if (showObf) add(root, E("div", "chip", "background:#e8434b;color:#fff;", "THE BOUNDARY SHE SHOULD HAVE USED: NEVER CROSSED"), 6, 36.6);
  }
  TRICKS.push({
    key: "peeking",
    title: "Peeking",
    scheme: [{
      text: "We checked <mark>every month</mark> and stopped at the good part.",
      build(root, ctx) {
        walkChart(root, ctx, false);
        const slot = add(root, E("div", "panel", "width:15cqw;padding:2.6cqw 1.2cqw 1.2cqw;text-align:center;"), 67, 8);
        slot.append(E("h6", "", "", "SUBGROUP SEARCH"));
        slot.append(E("div", "", "font-weight:800;font-size:1.25cqw;line-height:1.3;", "Star sign: Gemini"));
        slot.append(E("div", "", "font-size:.95cqw;line-height:1.3;color:#5d5679;margin-top:.3cqw;", "born May 21 to June 21"));
        slot.append(E("div", "big", "font-size:1.6cqw;margin-top:.6cqw;", "p = .03"));
        hideUntil(ctx, slot, "translateY(-4cqw)");
        add(root, P("liz", 12), 70, 26);
      },
    }],
    q: "Liz checked every month, stopped at the first p < .05, then searched subgroups and found one: Geminis (a star sign). What's the problem?",
    choices: ["Too many chances for a false positive (multiplicity)", "Confounding", "Allocation concealment", "Too few patients (low power)"],
    answer: 0,
    refs: [["O'Brien & Fleming 1979, A multiple testing procedure (Biometrics)", "https://doi.org/10.2307/2530245"], ["ISIS-2 1988 (Lancet): aspirin 'didn't work' for Geminis and Libras", "https://doi.org/10.1016/S0140-6736(88)92833-4"]],
    slides: "Clinical Trials and Meta-analysis deck: subgroups 51-52, DSMB and multiple looks 56-59. Survival and multiplicity deck 49-56",
    flag: "Multiplicity",
    say: "Every extra look is another chance for a <mark>false positive</mark>, so stopping rules are set in advance. A surprise subgroup only suggests a hypothesis: you <mark>can't find and prove it</mark> in one study.",
    flagBuild(root, ctx) {
      walkChart(root, ctx, true);
      add(root, P("liz", 12), 70, 26);
    },
    bust: {
      broke: "Multiplicity: repeated looks, many subgroups",
      fix: [
        "20 tests at α = 0.05: 1 − 0.95²⁰, about a 64% chance of at least one false positive.",
        "A DSMB sets stopping rules in advance. O'Brien-Fleming is very strict early and close to 0.05 at the end (alpha spending).",
        "Good subgroup analysis supports or checks the main finding. A surprise subgroup only generates a hypothesis: you can't find it and prove it in the same study.",
      ],
      memo: "Every extra look spends alpha. Subgroups generate hypotheses.",
      short: ["20 tests at α .05: 64% chance of a false positive", "O'Brien-Fleming: strict early, about .05 at the end"],
      art: "magnifier",
    },
  });

  /* 10. PLAN B: noninferiority */
  function ciChart(root, ctx, flag) {
    bg(root, "bg-board");
    const W = 440, H = 200, x0 = 20, pw = W - 40, cy = 96;
    const g = canvas(root, W, H, 4, 4, 64);
    const X = (d) => x0 + ((d + 8) / 16) * pw;
    const base = (marginT) => {
      g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
      g.fillStyle = C.ink; g.fillRect(x0, 160, pw, 2);
      for (let d = -8; d <= 8; d += 2) { g.fillRect(X(d), 160, 2, 5); g.fillStyle = C.mid; g.fillText(String(d), X(d) - (d < 0 ? 8 : 4), 170); g.fillStyle = C.ink; }
      g.fillStyle = C.mid; g.fillText("< LIPITORR BETTER", x0, 186); g.fillText("RAGUS BETTER >", W - 132, 186);
      dash(g, X(0), 20, X(0), 160, C.ink, 4, 3, 2);
      g.fillStyle = C.ink; g.fillText("NO DIFFERENCE", X(0) + 6, 20);
      // Ragus CI
      g.fillStyle = C.orange; g.fillRect(X(-3), cy, X(4) - X(-3), 4); g.fillRect(X(-3), cy - 8, 3, 20); g.fillRect(X(4) - 3, cy - 8, 3, 20);
      g.fillRect(X(0.5) - 6, cy - 4, 12, 12);
      g.fillText("RAGUS 95% CI", X(-3), cy - 22);
      if (marginT > 0) {
        dash(g, X(-5), 160, X(-5), 160 - 140 * marginT, C.flag, 5, 3, 3);
        if (marginT >= 1) { g.fillStyle = C.flag; g.fillText("MARGIN", X(-5) + 8, 34); g.fillText("(DRAWN TODAY)", X(-5) + 8, 46); }
      }
    };
    if (ctx.anim && !flag) {
      base(0);
      let k = 0;
      const step = () => { k++; base(k / 8); if (k < 8) ctx.later(120, step); else stampIt(); };
      onClick(ctx, step);
    } else { base(1); if (!flag) stampIt(true); }
    function stampIt(instant) {
      const s = add(root, E("div", "big", "font-size:2cqw;transform:rotate(-6deg);padding:.8cqw 1.2cqw;box-shadow:0 0 0 .4cqw #e8a33d, inset 0 0 0 .4cqw #e8a33d;background:rgba(246,241,228,.9);", "NONINFERIOR!"), 45, 12.5);
      if (!instant) s.animate([{ transform: "rotate(-6deg) scale(2)", opacity: 0 }, { transform: "rotate(-6deg) scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.25,.9,.3,1)" });
    }
    if (flag) {
      const chip = add(root, E("div", "chip", "background:#e8434b;color:#fff;", "SET THE MARGIN BEFORE ENROLLMENT, NOT AFTER"), 6, 35);
      pop(ctx, chip, 200);
    }
  }
  TRICKS.push({
    key: "planb",
    title: "Plan B",
    scheme: [{
      text: "Not better? Fine. It's <mark>just as good</mark>.",
      build(root, ctx) { ciChart(root, ctx, false); add(root, P("liz", 13), 70, 14); },
    }],
    q: "Ragus failed to beat Lipitorr, so Liz drew a noninferiority margin afterward. What's wrong?",
    choices: ["The confidence interval is too narrow", "The margin must be set before the trial", "It needs historical controls", "It should be analyzed per protocol only"],
    answer: 1,
    refs: [["Piaggio et al. 2012, CONSORT extension for noninferiority trials (JAMA)", "https://doi.org/10.1001/jama.2012.87802"]],
    slides: "Clinical Trials and Meta-analysis deck: noninferiority 53-55",
    flag: "Post-hoc noninferiority margin",
    say: "Noninferiority is for a drug that's <mark>already safer, cheaper or easier</mark>, with a margin set <mark>before</mark> the trial. Ragus has no advantage, and Liz drew her margin after the fact.",
    flagBuild(root, ctx) { ciChart(root, ctx, true); add(root, P("liz", 13), 70, 4); },
    bust: {
      broke: "A failed superiority trial relabeled as noninferior",
      fix: [
        "Noninferiority is for a new treatment that's already safer, cheaper, less invasive or easier (oral, once a day). It only has to be about as good.",
        "It needs a margin set and justified before the trial, a sample size built on that margin, ITT and per-protocol analyses, and confidence intervals.",
        "Noninferior if the whole CI stays above the margin; it may even show superiority. A failed superiority trial can't be relabeled.",
      ],
      memo: "Only for a drug that's safer or easier. Margin first.",
      short: ["Prespecified, justified margin; sample size built on it", "Whole CI above −margin; report ITT and per-protocol"],
      art: "pill",
    },
  });

  /* 11. PUBLISH ONLY THE WINNERS: publication bias */
  function forest(root, ctx) {
    const W = 300, H = 210;
    const g = canvas(root, W, H, 44, 4, 38);
    const X = (lr) => 40 + ((lr + 1.2) / 2.0) * (W - 60);
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.fillStyle = C.ink; g.fillText("FOREST PLOT", 8, 6);
    dash(g, X(0), 24, X(0), 180, C.ink, 4, 3, 2);
    g.fillStyle = C.mid; g.fillText("RR 1", X(0) - 14, 186);
    g.fillText("< RAGUS BETTER", 8, 198);
    const pub = META.pub.slice().sort((a, b) => a.n - b.n);
    pub.forEach((t, i) => {
      const y = 34 + i * 20;
      g.fillStyle = C.ink;
      const a = X(t.est - 1.96 * t.se), b = X(t.est + 1.96 * t.se);
      g.fillRect(Math.max(10, a) | 0, y, (Math.min(W - 10, b) - Math.max(10, a)) | 0, 2);
      const s = Math.max(4, Math.min(10, Math.sqrt(t.n) / 2.4)) | 0;
      g.fillStyle = C.orange; g.fillRect((X(t.est) - s / 2) | 0, (y + 1 - s / 2) | 0, s, s);
    });
    const P0 = META.pooled, y = 34 + pub.length * 20 + 6;
    const l = X(P0.est - 1.96 * P0.se), r = X(P0.est + 1.96 * P0.se), m = X(P0.est);
    g.fillStyle = C.blue;
    for (let d = 0; d <= 6; d++) { const w1 = (m - l) * (1 - d / 6), w2 = (r - m) * (1 - d / 6); g.fillRect((m - w1) | 0, y + d, (w1 + w2) | 0, 1); g.fillRect((m - w1) | 0, y - d, (w1 + w2) | 0, 1); }
    g.fillStyle = C.blue; g.fillText("POOLED p = " + (P0.p < 0.0001 ? "<.0001" : P0.p.toFixed(4)), 120, y + 12);
  }
  function funnel(root, ctx) {
    const W = 300, H = 210, cx = 150, half = 118;
    const g = canvas(root, W, H, 44, 4, 38);
    const X = (lr) => cx + (Math.max(-0.95, Math.min(0.95, lr)) / 0.95) * half;
    const lo = Math.sqrt(40), hi = Math.sqrt(600);
    const Y = (n) => 182 - ((Math.sqrt(n) - lo) / (hi - lo)) * 150;
    g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    g.fillStyle = C.ink; g.fillText("FUNNEL PLOT: ALL 20", 8, 6);
    g.fillStyle = C.mid; g.fillText("BIG", 6, 30); g.fillText("SMALL", 6, 168);
    // the empty corner: small trials that made Ragus look bad
    g.fillStyle = "rgba(232,67,75,.14)";
    for (let n = 40; n <= 260; n += 2) { const se = 2.2 / Math.sqrt(n); g.fillRect(X(0), Y(n) | 0, (X(1.96 * se) - X(0)) | 0, 3); }
    // the funnel around the truth (RR 1)
    for (let n = 40; n <= 600; n += 4) { const se = 2.2 / Math.sqrt(n); g.fillStyle = "#cdbf9e"; g.fillRect(X(-1.96 * se) | 0, Y(n) | 0, 2, 2); g.fillRect(X(1.96 * se) | 0, Y(n) | 0, 2, 2); }
    dash(g, X(0), 24, X(0), 186, C.ink, 4, 3, 2);
    META.trials.forEach((t) => {
      const x = X(t.est) | 0, y = Y(Math.min(600, Math.max(40, t.n))) | 0;
      if (t.pub) { g.fillStyle = C.ink; g.fillRect(x - 4, y - 4, 9, 9); g.fillStyle = C.orange; g.fillRect(x - 3, y - 3, 7, 7); }
      else { g.fillStyle = C.flag; g.fillRect(x - 4, y - 4, 9, 2); g.fillRect(x - 4, y + 3, 9, 2); g.fillRect(x - 4, y - 4, 2, 9); g.fillRect(x + 3, y - 4, 2, 9); }
    });
    g.fillStyle = C.flag; g.fillText("EMPTY", X(0.55) - 18, 150); g.fillText("CORNER", X(0.55) - 22, 160);
    g.fillStyle = C.ink; g.fillRect(96, 196, 7, 7); g.fillStyle = C.orange; g.fillRect(97, 197, 5, 5); g.fillStyle = C.ink; g.fillText("PUBLISHED", 108, 196);
    g.fillStyle = C.flag; g.fillRect(196, 196, 7, 2); g.fillRect(196, 201, 7, 2); g.fillRect(196, 196, 2, 7); g.fillRect(201, 196, 2, 7); g.fillStyle = C.ink; g.fillText("DRAWER", 208, 196);
    g.fillStyle = C.mid; g.fillText("< RAGUS BETTER", 8, 186 + 0);
    if (ctx.anim) g.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "cubic-bezier(.25,.9,.3,1)" });
  }
  function papers(root, ctx) {
    bg(root, "bg-board");
    const journal = add(root, E("div", "panel", "width:18cqw;height:17cqw;text-align:center;padding:2.8cqw 1cqw 1cqw;"), 3, 5);
    journal.append(E("h6", "", "", "PUBLISHED"));
    journal.append(E("div", "pixtext", "font-size:.85cqw;line-height:1.7;white-space:normal;", "NEW ENGLAND JOURNAL OF MAYBE"));
    const drawer = add(root, E("div", "", "width:18cqw;height:14cqw;background:#8a5a32;box-shadow:0 0 0 .4cqw #111a2b, .6cqw .6cqw 0 .4cqw #111a2b;"), 23, 26);
    drawer.append(E("div", "pixtext", "position:absolute;left:0;right:0;top:1.2cqw;text-align:center;font-size:.85cqw;color:#fbf8f2;", "FILE DRAWER"));
    drawer.append(E("div", "", "position:absolute;left:7cqw;top:5cqw;width:4cqw;height:1cqw;background:#ffcf3f;box-shadow:0 0 0 .3cqw #111a2b;"));
    let pi = 0, di = 0;
    const sorts = [];
    META.trials.forEach((t, i) => {
      const doc = P("paper", 3.4);
      const sx = 4 + (i % 10) * 3.6, sy = 23 + ((i / 10) | 0) * 4.4;
      const tx = t.pub ? 5 + (pi % 3) * 4.6 : 25 + (di % 5) * 3, ty = t.pub ? 12.6 + ((pi++ / 3) | 0) * 4.7 : 30 + ((di++ / 5) | 0) * 2.4;
      at(doc, tx, ty); root.append(doc);
      if (ctx.anim && ctx.click) { at(doc, sx, sy); sorts.push(() => { at(doc, tx, ty); doc.animate([{ left: sx + "cqw", top: sy + "cqw" }, { left: sx + "cqw", top: sy + "cqw", offset: .3 }, { left: tx + "cqw", top: ty + "cqw" }], { duration: 1400, delay: i * 50, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" }); }); }
    });
    if (sorts.length) ctx.click(() => sorts.forEach((f) => f()));
  }
  TRICKS.push({
    key: "winners",
    title: "Publish the winners",
    scheme: [{
      text: "Losers go in the drawer. <mark>Winners go to the FDA.</mark>",
      build(root, ctx) {
        papers(root, ctx);
        onClick(ctx, () => forest(root, ctx));
      },
    }],
    q: "Liz published only her 6 positive trials and pooled them. What's the problem, and how is it spotted?",
    choices: ["Heterogeneity, spotted on a forest plot", "Confounding, spotted in Table 1", "Multiplicity, spotted on a Kaplan-Meier curve", "Publication bias, spotted on a funnel plot"],
    answer: 3,
    refs: [["Egger et al. 1997, Bias in meta-analysis detected by a simple, graphical test (BMJ)", "https://doi.org/10.1136/bmj.315.7109.629"]],
    slides: "Clinical Trials and Meta-analysis deck: meta-analysis 60-69",
    flag: "Publication bias",
    say: "Small trials with bad results <mark>went unpublished</mark>, leaving an empty corner in the funnel plot. Pooling reduces chance, but it <mark>can't fix biased inputs</mark>.",
    flagBuild(root, ctx) { papers(root, { ...ctx, anim: false }); funnel(root, ctx); },
    bust: {
      broke: "Publication bias",
      fix: [
        "Meta-analysis pools trials as if they were one large stratified study: more power, a narrower CI.",
        "It only deals with chance. Bias and confounding in the original trials go straight through.",
        "Publication bias: positive studies get published more. On a funnel plot, small studies should scatter on both sides; an empty corner means missing trials.",
        "Test for heterogeneity: do the trials disagree more than chance allows (effect modification, study quality)?",
      ],
      memo: "Meta-analysis fixes chance, not bias.",
      short: ["Funnel plot: an empty corner means missing trials", "Pooling adds power, but bias goes straight through"],
      art: "paper",
    },
  });

  /* ---------- the story order: from supplement shelf to Phase III and the FDA ---------- */
  const PHASE_STEPS = ["BEFORE TRIALS", "PHASE I", "PHASE II", "PHASE III", "PHASE IV"];
  const STORY = {
    fans:      { phase: 0, line: "Ragus already sells as a supplement. No trials yet." },
    onedrop:   { phase: 2, line: "Small, patients with the disease, usually no comparison group.", note: "Phase I done: no toxic dose found. It's sugar." },
    pressure:  { phase: 2, line: "Small, patients with the disease, usually no comparison group." },
    "1995":    { phase: 2, line: "Small, patients with the disease, usually no comparison group." },
    stages:    { phase: 2, line: "Small, patients with the disease, usually no comparison group." },
    aspirin:   { phase: 2, line: "Small, patients with the disease, usually no comparison group." },
    nurse:     { phase: 3, line: "The randomized trial big enough for FDA approval." },
    goalposts: { phase: 3, line: "The randomized trial big enough for FDA approval." },
    dropouts:  { phase: 3, line: "The randomized trial big enough for FDA approval." },
    peeking:   { phase: 3, line: "The randomized trial big enough for FDA approval." },
    planb:     { phase: 3, line: "The randomized trial big enough for FDA approval." },
    winners:   { phase: 3, line: "Trials done. Time to convince the FDA." },
  };
  const ORDER = ["fans", "onedrop", "pressure", "1995", "stages", "aspirin", "nurse", "goalposts", "dropouts", "peeking", "planb", "winners"]; // an array: object keys like "1995" would sort first
  TRICKS.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  TRICKS.forEach((t) => Object.assign(t, STORY[t.key]));
  // the four choices for each case (similar length, each a plausible "concept: reason"),
  // which one is right, and why each is right or wrong, shown after the room locks an answer
  const CHOICES = {
    "fans": {
      "choices": [
        "Effect modification: Ragus works better in some groups",
        "Recall bias: users misremembered their Ragus use",
        "Confounding: healthier people chose to take Ragus",
        "Reverse causation: heart attacks made people quit Ragus"
      ],
      "answer": 2,
      "why": [
        "Effect modification means the effect differs between subgroups. This is one overall comparison with no subgroups.",
        "Recall bias is a case-control problem. This cohort recorded Ragus use up front.",
        "Ragus users jog and skip cigarettes, which lowers heart attacks on their own. That's confounding.",
        "Ragus use was recorded before any heart attacks, so the outcome couldn't change who took it."
      ]
    },
    "onedrop": {
      "choices": [
        "False negatives: the sickest people tested negative",
        "False positives: healthy people were called sick",
        "Hawthorne effect: patients knew they were watched",
        "Regression to the mean: patients enrolled at their worst"
      ],
      "answer": 1,
      "why": [
        "Missing sick people would shrink the trial, not make its patients healthier. Requiring BOTH tests (serial) is what adds false negatives.",
        "Positive if EITHER test is positive raises sensitivity but adds false positives: 17 of the 27 were never sick, so they survived.",
        "Being watched can't keep 17 people alive who were never sick.",
        "They were enrolled by a test result, not an extreme measurement."
      ]
    },
    "pressure": {
      "choices": [
        "Confounding: older patients happened to enroll",
        "Regression to the mean: picked on one high reading",
        "Publication bias: only good readings were reported",
        "Lead-time bias: high blood pressure was caught earlier"
      ],
      "answer": 1,
      "why": [
        "Age doesn't change between two visits, and confounding needs a comparison group.",
        "Picked for one high reading, most drift back toward their usual BP on their own: regression to the mean.",
        "Every enrolled patient's second reading is shown, not a chosen few.",
        "Lead time is about screening and survival time, not a repeat BP reading."
      ]
    },
    "1995": {
      "choices": [
        "Recall bias: the 1995 survival records are unreliable",
        "Historical controls: survival improves over time anyway",
        "Hawthorne effect: Ragus patients knew they were watched",
        "Regression to the mean: 1995 patients were at their worst"
      ],
      "answer": 1,
      "why": [
        "Survival comes from records, not memory. The real issue is the 31-year gap.",
        "Care, diagnosis and the denominator all changed since 1995, so later patients do better anyway.",
        "Being watched can't explain a 31-year gap in survival.",
        "Nobody in 1995 was selected on an extreme value."
      ]
    },
    "stages": {
      "choices": [
        "Lead-time bias: the scan diagnosed patients earlier",
        "Confounding: healthier patients got the new scan",
        "Stage migration: the sickest moved up a stage",
        "Length-time bias: the scan found slower disease"
      ],
      "answer": 2,
      "why": [
        "Lead time adds survival time after diagnosis. Here nobody's survival changed, only their stage.",
        "Every patient got the same scan. Nobody was selected.",
        "The sickest Stage I patient moved to Stage II, raising both averages while overall survival stayed the same.",
        "Length-time bias is about which cases screening finds. Here the same patients were only re-labeled."
      ]
    },
    "aspirin": {
      "choices": [
        "Type I error: the result is a false positive",
        "Selection bias: the 20 patients were hand-picked",
        "Low power: 20 patients is too few to tell",
        "Multiplicity: too many outcomes were compared"
      ],
      "answer": 2,
      "why": [
        "A type I error is a false positive. Here nothing was significant at all.",
        "Even perfectly chosen patients wouldn't help: 20 is too few.",
        "With 20 patients, even aspirin's real benefit would be missed about 8 times in 10.",
        "Only one outcome, strokes, was compared."
      ]
    },
    "nurse": {
      "choices": [
        "Blinding: the nurse knew who was getting Ragus",
        "Allocation concealment: she could predict the next slot",
        "Intention to treat: a patient was moved after randomizing",
        "External validity: the patients aren't typical"
      ],
      "answer": 1,
      "why": [
        "Blinding protects after assignment. Her guess changed who was enrolled where, before assignment.",
        "Whoever enrolls patients must not be able to predict the next assignment. That's allocation concealment.",
        "Nobody switched arms after randomization; the sick patient was steered before it.",
        "Generalizability isn't the issue. The groups became unequal inside the trial."
      ]
    },
    "goalposts": {
      "choices": [
        "Low power: too few patients to judge success fairly",
        "Multiplicity: too many outcomes tested at once",
        "Selection bias: only health-conscious volunteers enrolled",
        "Measurement: unblinded, padded composite, no comparison"
      ],
      "answer": 3,
      "why": [
        "Sample size isn't the issue on these cards.",
        "Nothing was tested many times. Each card shows one misleading measure.",
        "Who enrolled isn't the issue. How success was measured is.",
        "Each card has its own flaw: feelings judged unblinded, a composite padded with minor hospital visits (they drive the 30%, not deaths or strokes), and responders with no comparison."
      ]
    },
    "dropouts": {
      "choices": [
        "Per protocol: analyze only those who finished",
        "As treated: analyze by the drug actually taken",
        "Worst case only: count every dropout as a failure",
        "Intention to treat: analyze all as randomized"
      ],
      "answer": 3,
      "why": [
        "That's what Liz did. People who quit differ from people who stay.",
        "Analyzing by drug actually taken also breaks randomization.",
        "A worst-case analysis is a useful check, but the main analysis keeps everyone as randomized.",
        "Intention to treat keeps the groups comparable: once randomized, always analyzed."
      ]
    },
    "peeking": {
      "choices": [
        "Confounding: the two arms weren't balanced",
        "Low power: too few months of data",
        "Multiplicity: many looks and many subgroups",
        "Allocation concealment: results leaked early"
      ],
      "answer": 2,
      "why": [
        "Randomization handled balance. The problem is repeated testing.",
        "Low power hides real effects. Here chance created a fake one.",
        "Twelve monthly looks plus subgroups gave chance many tries to hit p < .05.",
        "No assignments leaked. The analysis was just repeated."
      ]
    },
    "planb": {
      "choices": [
        "The confidence interval is too wide",
        "The margin must be set before the trial",
        "Noninferiority needs historical controls",
        "It must be analyzed per protocol only"
      ],
      "answer": 1,
      "why": [
        "The CI's width isn't the issue. The margin was chosen after seeing it.",
        "A noninferiority margin is set and justified before the trial, not drawn to fit the data.",
        "Historical controls would make it worse, not better.",
        "Noninferiority trials report both ITT and per-protocol."
      ]
    },
    "winners": {
      "choices": [
        "Heterogeneity: the trials disagree with each other",
        "Confounding: the published trials were unbalanced",
        "Multiplicity: too many trials were run",
        "Publication bias: the losing trials were hidden"
      ],
      "answer": 3,
      "why": [
        "The published trials agree. The disagreeing ones were hidden.",
        "Each trial was randomized. What's missing is whole trials.",
        "Running 20 trials isn't the flaw. Hiding 14 of them is.",
        "Only positive trials were published. The funnel plot's empty corner shows the missing ones."
      ],
      "q": "Liz published only her 6 positive trials and pooled them. What's the main problem?"
    }
  };
  TRICKS.forEach((t) => Object.assign(t, CHOICES[t.key]));

  /* ---------- non-trick scenes ---------- */
  function title(root, ctx) {
    const W = 196, H = 131; // the stage's shape, so nothing is cropped
    const g = canvas(root, W, H, 0, 0, 84);
    const bands = ["#0b1830", "#0f2240", "#16325c", "#1f467a", "#2a5a96", "#3a5f9a", "#7fa8d9", "#e8a33d", "#f2c98a"];
    g.fillStyle = bands[0]; g.fillRect(0, 0, W, H);
    g.translate(0, 31);
    bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, 70 - (bands.length - i) * 6 + 12, W, 12); });
    const r = rng(7); g.fillStyle = "#fbf8f2";
    for (let i = 0; i < 70; i++) g.fillRect(r() * W | 0, (r() * 66 | 0) - 31, 1, 1);
    const sil = "#0b1830";
    g.fillStyle = sil; g.fillRect(16, 38, 30, 40); g.fillRect(22, 32, 18, 8);
    g.fillStyle = "#ffcf3f"; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if ((a * 7 + b * 3) % 5) g.fillRect(19 + b * 4, 42 + a * 5, 2, 2);
    g.fillStyle = "#e8a33d"; g.fillRect(29, 33, 4, 6); g.fillRect(27, 35, 8, 2);
    g.fillStyle = sil; g.fillRect(156, 44, 16, 8); g.fillRect(158, 42, 12, 2); g.fillRect(158, 52, 2, 26); g.fillRect(168, 52, 2, 26); g.fillRect(163, 52, 2, 26);
    g.fillRect(120, 40, 8, 38); g.fillRect(118, 38, 12, 3); g.fillRect(122, 34, 4, 4);
    g.fillStyle = "#ffcf3f"; g.fillRect(123, 44, 2, 3);
    g.fillStyle = sil; [[0, 62, 16], [46, 58, 22], [68, 64, 18], [86, 56, 26], [130, 62, 22], [174, 60, 24]].forEach(([x, y, w]) => g.fillRect(x, y, w, 20));
    g.fillStyle = "#1d3a1f"; g.fillRect(0, 78, W, H - 78);
    for (let row = 0; row < 3; row++) {
      const y0 = 80 + row * 7;
      for (let i = -2; i < W; i += 6) {
        const ox = i + (row % 2) * 3;
        g.fillStyle = "#2f6b2a"; g.fillRect(ox + 2, y0 - 4, 1, 8);
        g.fillStyle = "#4f9a3a"; g.fillRect(ox, y0 - 2, 2, 1); g.fillRect(ox + 3, y0 - 3, 2, 1);
        g.fillStyle = "#ffcf3f"; g.fillRect(ox + 2, y0 - 6, 1, 2);
      }
    }
    const wrap = add(root, E("div", "", "left:0;right:0;top:4cqw;display:grid;justify-items:center;gap:1.3cqw;"));
    wrap.append(E("div", "pixtext", "font-size:1.3cqw;color:#f3efe6;letter-spacing:.3cqw;text-shadow:.25cqw .25cqw 0 #111a2b;", "A CLINICAL TRIALS CAPER"));
    wrap.append(E("div", "big display", "color:#e8434b;font-size:6cqw;letter-spacing:.3cqw;text-shadow:.5cqw .5cqw 0 #111a2b,-.25cqw -.25cqw 0 #ffcf3f;", "THERANOPE"));
    wrap.append(E("div", "pixtext", "font-size:1.5cqw;color:#ffcf3f;background:#111a2b;padding:.7cqw 1.2cqw;", "FAKE IT TILL p &lt; 0.05"));
    const line = add(root, E("div", "", "left:0;right:0;bottom:4.4cqw;display:flex;justify-content:center;align-items:flex-end;gap:2cqw;"));
    line.append(P("liz", 11), P("ragus", 8), P("onedrop", 6.8));
    const rb = line.children[1]; rb.classList.add("bob");
    line.append(P("student", 9.4, Sprite.CREW[0]), P("student", 9.4, Sprite.CREW[3]), P("inspector", 11), P("gayed", 11));
    const press = add(root, E("div", "pixtext", "left:0;right:0;bottom:18.5cqw;text-align:center;font-size:1.3cqw;color:#ffcf3f;animation:blink 1s steps(2) infinite;", "PRESS &#9654; TO START"));
    press.style.left = "0";
  }

  function pitch(root, ctx) {
    office(root);
    add(root, E("div", "sign", "", "THERANOPE HQ <em>RESEARCH PARK, CHAMPAIGN</em>"), 3, 2.4);
    add(root, P("liz", 21), 10, 11.5);
    const ped = add(root, E("div", "", "width:9cqw;height:6cqw;background:#fbf8f2;box-shadow:0 0 0 .4cqw #111a2b;"), 30, 26.4);
    ped.append(E("div", "pixtext", "position:absolute;left:0;right:0;top:1.8cqw;text-align:center;font-size:.9cqw;", "RAGUS"));
    const rg = add(root, P("ragus", 9), 30.5, 16.5); rg.classList.add("bob");
  }

  /* the rules as a picture: she cheats, you pick, it counts */
  function rules(root, ctx) {
    bg(root, "bg-board");
    const tile = (x, cap) => {
      const t = add(root, E("div", "panel", "width:23cqw;height:21cqw;display:grid;place-items:center;"), x, 4);
      add(root, E("div", "pixtext", "font-size:1.5cqw;text-align:center;width:23cqw;", cap), x, 27);
      return t;
    };
    const a = tile(3, "SHE CHEATS");
    const lz = P("liz", 13); lz.style.cssText += "position:absolute;left:3cqw;top:4cqw;"; a.append(lz);
    const pl = P("pill", 3.6); pl.style.cssText += "position:absolute;left:15cqw;top:5cqw;"; a.append(pl);
    a.append(at(E("div", "big", "position:absolute;font-size:3cqw;", "&#8595;"), 16, 10));
    const b = tile(30.5, "YOU PICK");
    const g = E("div", "", "display:grid;grid-template-columns:1fr 1fr;gap:1cqw;");
    "ABCD".split("").forEach((l, i) => g.append(E("div", "", `width:6cqw;height:5cqw;display:grid;place-items:center;font-weight:800;font-size:2cqw;color:${i === 1 ? "#111a2b" : "#f3efe6"};background:${i === 1 ? "#ffcf3f" : "#111a2b"};`, l)));
    b.append(g);
    const c = tile(58, "IT COUNTS");
    const rows = E("div", "", "display:grid;gap:1.4cqw;");
    rows.append(E("div", "", "display:flex;align-items:center;gap:1cqw;font-weight:800;font-size:1.7cqw;color:#2f7a32;", "<span style='display:grid;place-items:center;width:3.4cqw;height:3.4cqw;background:#3f9a44;color:#fff'>&#10003;</span>CAUGHT: p &#8593;"));
    const miss = E("div", "", "display:flex;align-items:center;gap:1cqw;font-weight:800;font-size:1.7cqw;color:#5d6577;");
    miss.append(P("flag", 3.4, { r: "#8b93a6" }));
    miss.append(E("span", "", "", "MISSED: p &#8595;"));
    rows.append(miss);
    c.append(rows);
    const strip = add(root, E("div", "", "left:3cqw;right:3cqw;top:32.4cqw;padding:1.1cqw 1.6cqw;background:#111a2b;color:#f3efe6;display:flex;align-items:center;justify-content:center;gap:1.4cqw;font-weight:800;font-size:1.7cqw;"));
    strip.innerHTML = "<span style='color:#ffcf3f'>3 MISSES</span><span>&#8594;</span><span>p &lt; .05</span><span>&#8594;</span><span style='color:#f2c98a'>RAGUS APPROVED</span>";
    [a, b, c, strip].forEach((n, i) => pop(ctx, n, 150 + i * 350));
  }

  function valuation(root, ctx) {
    office(root);
    const cover = add(root, E("div", "", "width:24cqw;height:33cqw;background:#e8434b;box-shadow:0 0 0 .5cqw #111a2b, 1cqw 1cqw 0 .5cqw #111a2b;transform:rotate(-4deg);display:grid;justify-items:center;align-content:start;padding-top:1.4cqw;gap:1cqw;"), 5, 4.5);
    cover.append(E("div", "big display", "font-size:3cqw;color:#fbf8f2;", "FORBZ"));
    cover.append(P("liz", 17));
    cover.append(E("div", "pixtext", "font-size:.9cqw;color:#fbf8f2;text-align:center;line-height:1.7;white-space:normal;padding:0 1.4cqw;", "THE NEXT STEVE JOBS?"));
    pop(ctx, cover, 0, "rotate(-4deg) scale(.6)");
    const v = add(root, E("div", "big", "font-size:3.1cqw;", "$9,000,000,000"), 33, 24);
    pop(ctx, v, 600, "scale(1.6)");
    add(root, E("div", "chip", "", "THERANOPE IPO"), 34, 33);
    for (let i = 0; i < 12; i++) {
      const b = P("bag", 3.4);
      at(b, 32 + (i * 4.1) % 46, -6);
      root.append(b);
      const endY = 4 + (i * 7) % 16;
      if (ctx.anim) b.animate([{ top: "-6cqw" }, { top: endY + "cqw" }], { duration: 900 + (i % 4) * 200, delay: i * 120, easing: "cubic-bezier(.25,.9,.3,1)", fill: "both" });
      else b.style.top = endY + "cqw";
    }
  }

  function shutdown(root, ctx) {
    bg(root, "bg-night");
    const wrap = add(root, E("div", "", "left:0;right:0;top:3cqw;display:grid;justify-items:center;gap:1.4cqw;"));
    wrap.append(E("div", "big display", "font-size:4cqw;", "THERANOPE"));
    wrap.append(E("div", "pixtext", "font-size:1.6cqw;color:#fbf8f2;background:#e8434b;padding:.8cqw 1.4cqw;", "SHUT DOWN"));
    const cell = add(root, E("div", "", "width:22cqw;height:20cqw;background:#2a3a55;box-shadow:0 0 0 .5cqw #111a2b;display:grid;place-items:end center;"), 31, 18);
    cell.append(P("liz", 17));
    for (let i = 0; i < 6; i++) cell.append(at(E("div", "", "position:absolute;top:0;bottom:0;width:.8cqw;background:#8b93a6;box-shadow:.2cqw 0 0 #111a2b;"), 1.4 + i * 3.6, 0));
    if (ctx.anim) cell.animate([{ transform: "translateY(-30cqw)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.25,.9,.3,1)" });
  }

  function summary(root, ctx, answers) {
    bg(root, "bg-board");
    const grid = add(root, E("div", "", "left:2.4cqw;right:2.4cqw;top:2.4cqw;bottom:2cqw;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:1cqw;"));
    TRICKS.forEach((t, i) => {
      const a = answers && answers[i], ok = a && a.ok;
      const c = E("div", "", "position:relative;color:#111a2b;background:#fffdf6;box-shadow:0 0 0 .3cqw #111a2b;padding:.6cqw .8cqw;overflow:hidden;display:grid;grid-template-columns:auto 1fr;gap:1cqw;align-items:center;");
      c.append(E("b", "", `display:grid;place-items:center;width:2.6cqw;height:2.6cqw;font-size:1.2cqw;color:#fff;background:${ok ? "#3f9a44" : "#8b93a6"};`, String(i + 1)));
      c.append(E("div", "", "min-width:0;", `<div style="font-size:1.25cqw;font-weight:800;line-height:1.15">${t.flag}</div><div style="font-size:1.05cqw;color:#8f1d14;margin-top:.25cqw;line-height:1.2">${t.bust.memo}</div>`));
      grid.append(c);
      pop(ctx, c, i * 60);
    });
    const end = E("div", "", "display:grid;place-items:center;background:#16325c;color:#f3efe6;font-weight:800;font-size:1.6cqw;text-align:center;line-height:1.3;padding:1cqw;cursor:pointer;");
    end.dataset.openCase = "";
    end.title = "Open the Case File (C)";
    end.innerHTML = "FULL CASE FILE<br><span style='color:#ffcf3f'>with sources</span>";
    grid.append(end);
  }

  function quizScene(root, ctx, qi) {
    const by = QUIZZES[qi].by;
    bg(root, "bg-board");
    add(root, P(by, 24), 6, 10);
    add(root, E("div", "pixtext", "font-size:1.4cqw;color:#16325c;", "QUIZ PREVIEW"), 6, 4);
    if (by !== "gayed") return; // the explained answer rows cover it; only Dr. Gayed's own words get a card
    const card = add(root, E("div", "panel quiz-explain", "width:52cqw;padding:2.6cqw 2.6cqw 2.2cqw;font-size:2.3cqw;font-weight:600;line-height:1.3;"), 28, 9);
    card.append(E("h6", "", "", by === "gayed" ? "DR. GAYED, IN LECTURE" : "INSPECTOR RANDY MIZE"));
    const body = E("div"); body.id = "quizExplain";
    body.innerHTML = "<span style='color:#8a7a55'>His words appear after you answer.</span>";
    card.append(body);
  }

  function giveaway(root, ctx) {
    bg(root, "bg-night");
    add(root, E("div", "big display", "left:0;right:0;text-align:center;font-size:2.2cqw;color:#e8a33d;", "EVERYONE GETS A RAGUS"), 0, 2.6);
    const rg = add(root, P("ragus", 7), 4, 1.2); rg.classList.add("bob");
    const box = add(root, E("div", "panel", "left:4cqw;right:4cqw;top:8.4cqw;padding:2.4cqw 2.4cqw 1.6cqw;"));
    box.append(E("h6", "", "", "REFERENCES"));
    const papers = [];
    TRICKS.forEach((t) => (t.refs || []).forEach(([l]) => { if (!papers.includes(l)) papers.push(l); }));
    const lecture = [
      "Gayed N. Clinical Trials and Meta-analysis, lecture 11/18 (slides and transcript)",
      "Course decks: Diagnostic testing; Stats/Epi indices and studies; Risk, bias and confounding; Survival and multiplicity",
    ];
    const cols = E("div", "", "display:grid;grid-template-columns:1fr 1fr;gap:.8cqw 2.4cqw;font-size:1.35cqw;line-height:1.3;");
    [...lecture, ...papers].forEach((r) => cols.append(E("div", "", "", r)));
    box.append(cols);
    box.append(E("div", "", "margin-top:1.4cqw;font-size:1.3cqw;font-weight:700;color:#5d5679;", "Links to every paper are in the Case File (press C)."));
  }

  const PHASES = [
    ["PHASE I", "Dose + toxicity", "healthy volunteers OK"],
    ["PHASE II", "Small, no controls", "patients with the disease"],
    ["PHASE III", "Randomized trial", "the approval decision"],
    ["PHASE IV", "Post-marketing", "everyone who takes it"],
  ];
  function phaseStrip(root, ctx, active, note) {
    const strip = add(root, E("div", "", "left:3cqw;right:3cqw;top:2.4cqw;display:grid;grid-template-columns:repeat(4,1fr);gap:1cqw;"));
    PHASES.forEach(([h, a, b], i) => {
      const on = i === active;
      const c = E("div", "", `position:relative;padding:.9cqw 1.1cqw;background:${on ? "#e8a33d" : i < active ? "#fffdf6" : "#e6dcc4"};color:#111a2b;box-shadow:0 0 0 .3cqw #111a2b;${i > active ? "opacity:.55;" : ""}`);
      c.innerHTML = `<div style="font-weight:800;font-size:1.25cqw;letter-spacing:.06em">${h}</div><div style="font-weight:700;font-size:1.5cqw;margin-top:.2cqw">${a}</div><div style="font-size:1.1cqw;opacity:.8">${b}</div>`;
      strip.append(c);
    });
    if (note) {
      const n = add(root, E("div", "pixtext", "font-size:1.05cqw;color:#fff;background:#111a2b;padding:.4cqw .8cqw;", note), 3 + active * 19.8 + 1, 10.4);
      pop(ctx, n, 400);
    }
  }

  /* Phase IV: a million real patients show what a trial of thousands could not */
  function phase4(root, ctx) {
    bg(root, "bg-board");
    phaseStrip(root, ctx, 3, "YOU ARE HERE");
    const crowd = add(root, E("div", "panel", "width:40cqw;height:26.5cqw;"), 3, 14.5);
    crowd.append(E("h6", "", "", "1,000,000 PEOPLE TAKE RAGUS"));
    const grid = E("div", "", "position:absolute;left:1.6cqw;right:1.6cqw;top:2.8cqw;display:grid;grid-template-columns:repeat(10,1fr);gap:.4cqw .2cqw;justify-items:center;");
    for (let i = 0; i < 30; i++) {
      const harmed = i === 7 || i === 22;
      const im = P("patient", 4.2, harmed ? { X: "#e8a33d", ...SICK } : { X: "#e8a33d" });
      grid.append(im);
      if (ctx.anim) im.animate([{ opacity: 0, transform: "translateY(1cqw)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: i * 25, easing: "ease-out", fill: "backwards" });
    }
    crowd.append(grid);
    const rep = add(root, E("div", "panel", "width:34cqw;height:26.5cqw;padding:3cqw 2cqw 1.6cqw;display:grid;align-content:start;gap:.9cqw;"), 47, 14.5);
    rep.append(E("h6", "", "", "SURVEILLANCE REPORTS"));
    const row = (label, val, col) => {
      const r = E("div", "", "display:flex;justify-content:space-between;align-items:baseline;gap:1cqw;border-bottom:.2cqw solid #e6dcc4;padding-bottom:.6cqw;");
      r.innerHTML = `<span style="font-size:1.5cqw;font-weight:600">${label}</span><b style="font-size:2.2cqw;color:${col}">${val}</b>`;
      rep.append(r); return r.querySelector("b");
    };
    const count = row("Strokes after swapping aspirin for Ragus", "0", "#e8434b");
    row("That's a rate of", "2 per 1,000", "#e8434b");
    row("Real-world benefit", "none", "#6b5a3a");
    const target = 2000;
    if (ctx.anim) { let k = 0; const tick = () => { k++; count.textContent = Math.round(target * Math.min(1, k / 18)).toLocaleString(); if (k < 18) ctx.later(60, tick); }; ctx.later(500, tick); }
    else count.textContent = target.toLocaleString();
    const st = E("div", "display", "position:absolute;right:1.6cqw;bottom:1.2cqw;font-size:1.5cqw;color:#e8434b;padding:.8cqw 1.1cqw;transform:rotate(-6deg);box-shadow:0 0 0 .4cqw #e8434b, inset 0 0 0 .4cqw #e8434b;background:rgba(255,253,246,.9);", "WITHDRAWN");
    rep.append(st);
    if (ctx.anim) st.animate([{ transform: "rotate(-6deg) scale(2.2)", opacity: 0 }, { transform: "rotate(-6deg) scale(1)", opacity: 1 }], { duration: 420, delay: 1700, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" });
  }

  function rejected(root, ctx) {
    office(root);
    root.append(E("div", "", "position:absolute;left:0;right:0;top:0;height:13cqw;background:#f6f1e4;"));
    phaseStrip(root, ctx, 2, "STOPPED HERE");
    const letter = add(root, E("div", "panel", "width:30cqw;height:25cqw;padding:2.4cqw 2.2cqw;transform:rotate(-3deg);"), 6, 15.5);
    letter.append(E("div", "pixtext", "font-size:1.2cqw;color:#16325c;", "U.S. FOOD AND DRUG ADMIN."));
    letter.append(E("div", "", "margin-top:1.4cqw;font-size:1.5cqw;line-height:1.35;color:#111a2b;", "Re: Ragus (sugar)<br>Decision: <b>not approved</b>.<br>Reason: the M1s caught you."));
    const st = E("div", "display", "position:absolute;left:3cqw;bottom:3.4cqw;font-size:2.4cqw;color:#e8434b;padding:1cqw 1.4cqw;transform:rotate(-10deg);box-shadow:0 0 0 .5cqw #e8434b, inset 0 0 0 .5cqw #e8434b;", "REJECTED");
    letter.append(st);
    if (ctx.anim) st.animate([{ transform: "rotate(-10deg) scale(2.4)", opacity: 0 }, { transform: "rotate(-10deg) scale(1)", opacity: 1 }], { duration: 420, delay: 500, easing: "cubic-bezier(.25,.9,.3,1)", fill: "backwards" });
    add(root, P("liz", 18), 52, 16);
    const sw = add(root, P("sweat", 2.4), 64, 16);
    if (ctx.anim) sw.animate([{ transform: "translateY(0)" }, { transform: "translateY(1.4cqw)" }], { duration: 900, iterations: Infinity });
  }

  const QUIZZES = [
    {
      q: "Which is TRUE of complete randomization?",
      choices: ["It guarantees equal group sizes", "It guarantees balanced groups", "It deals with unknown confounders", "It makes Table 1 p-values meaningful"],
      answer: 2,
      by: "gayed",
      explain: "“Ensures process fairness is correct. <mark>Ensures balance is not correct.</mark> Deals with unknown confounders: that is correct.”",
    },
    {
      q: "A drug causes a rare but serious harm in 2 of every 1,000 patients. When is it most likely caught?",
      choices: ["Phase I", "Phase II", "Phase III", "Phase IV"],
      answer: 3,
      by: "inspector",
      explain: "Even a large Phase III trial is too small to see a 2-in-1,000 harm. It shows up in <mark>Phase IV</mark>, post-marketing surveillance.",
    },
    {
      q: "Only highly adherent patients, one academic center, per-protocol analysis. Versus a pragmatic trial, it is...",
      choices: ["More internally valid, less generalizable", "More generalizable, less internally valid", "More of both", "Less of both"],
      answer: 0,
      by: "gayed",
      explain: "“Efficacy: does the medicine work when <mark>administered</mark>? Effectiveness: does the medicine work when <mark>prescribed</mark>?” “Validity is easier in efficacy. Generalizability will be low.”",
    },
  ];

  [["Unequal sizes are allowed, like 1:2.", "Balance isn't guaranteed, especially in small trials.", "Randomization handles confounders you don't even know about.", "Table 1 p-values only say how unlucky you were. Look at the numbers."], ["Phase I finds the dose in a few people.", "Phase II is small and usually uncontrolled.", "Even a big Phase III can't see a 2-in-1,000 harm.", "Once millions take the drug, rare harms appear: post-marketing surveillance."], ["Ideal patients and conditions give strong internal validity but don't match real practice.", "It's the reverse: ideal conditions trade generalizability for validity.", "Hand-picking ideal patients costs generalizability.", "Ideal conditions raise internal validity, they don't lower it."]].forEach((w, i) => (QUIZZES[i].why = w));

  /* extra facts for the Case File page */
  const EXTRAS = [
    { title: "CONFOUNDING VS EFFECT MODIFICATION VS REAL", items: [
      "Stratify by the third variable, then compare the strata to <b>each other</b> first.",
      "<b>Strata disagree</b> (aspirin: men 0.6, women 1.0; lecture: men 0.4, women 1.0): effect modification. Report each stratum; don't adjust or pool.",
      "<b>Strata agree with each other but not with crude</b> (1.0 and 1.0 vs crude 0.38): confounding. Adjust (or restrict, match, randomize).",
      "<b>Strata match crude</b> (aspirin: 0.75 in every group): a real effect, at least not explained by that variable.",
      "On the causal path (alcohol raises HDL, HDL protects the heart)? A <b>mediator</b>, not a confounder.",
    ] },
    { title: "RANDOMIZATION: TRUE OR FALSE", items: [
      "<b>Ensures process fairness:</b> true. Everyone has the same chance process.",
      "<b>Deals with unknown confounders:</b> true, in a large enough sample.",
      "<b>Ensures balance:</b> false, especially in small trials. You may still need to adjust.",
      "<b>Means equal group sizes:</b> false. It can be 1:2 on purpose.",
      "<b>Table 1</b> asks \"did randomization work?\" Look at the numbers; its p-values only say how unlucky you were.",
    ] },
    { title: "TRIAL PHASES", items: [
      "<b>Phase I:</b> find the toxic dose, then the right dose. Small; healthy volunteers for some drugs, patients out of options in oncology.",
      "<b>Phase II:</b> patients with the disease, usually small and without a comparison group.",
      "<b>Phase III:</b> the randomized trial big enough for FDA approval.",
      "<b>Phase IV:</b> anything post-marketing. A rare, serious harm (2 in 1,000) is most likely caught here.",
    ] },
    { title: "DESIGN EXTRAS", items: [
      "<b>Efficacy</b> (does it work when given? internal validity) vs <b>effectiveness</b> (does it work when prescribed? external validity, generalizability).",
      "<b>Crossover:</b> each patient is their own control, so it handles unknown confounders without randomizing. Problems: impractical for one-time treatments, latency, residual effect, order effect.",
      "<b>Exclusions</b> tell you who the result applies to. 'Lost to follow-up' or 'noncompliant' before anyone was randomized makes no sense.",
      "<b>DSMB</b> duties: current participants, future patients, and evidence strong enough to change practice and withstand criticism.",
    ] },
    { title: "STUDY TYPES", items: [
      "<b>Case-control:</b> start from the outcome, look back at exposure. Odds ratio. Good for rare disease. Watch for recall bias.",
      "<b>Cohort:</b> start from exposure, follow forward (or back, retrospective). Relative risk, incidence.",
      "<b>Cross-sectional:</b> one snapshot. Prevalence.",
      "<b>Clinical trial:</b> like a cohort, except the investigator assigns the exposure.",
    ] },
  ];

  window.Heist = { TRICKS, EXTRAS, QUIZZES, PHASE_STEPS, scenes: { title, pitch, rules, valuation, phase4, rejected, shutdown, summary, quizScene, giveaway }, E, P, at };
})();
