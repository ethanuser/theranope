/* Theranope: the presenter engine. Two characters: Liz cheats, Inspector Randy Mize (DSMB) busts her.
   Every trick runs the same three beats:
     1. scheme  - the scene shows the data, Liz gives her spin, p drops
     2. freeze  - full-screen multiple choice; a right answer blocks the trick (p bounces back)
     3. bust    - a red-flag banner names it, the scene shows the evidence, the Inspector gives the fix
   Three misses put p under .05 (approved, then shut down in Phase IV); fewer and the FDA rejects Ragus.
   The screen and the dialogue never say the same thing twice. */
(function () {
  const { TRICKS, EXTRAS, QUIZZES, PHASE_STEPS, scenes, E, P } = window.Heist;
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), scene = $("scene"), freeze = $("freeze");

  /* ---------- settings (per viewer, optional) ---------- */
  const PREF_KEY = "theranope.prefs";
  const prefs = Object.assign({ typing: true, presenter: false }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } })());
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };

  /* ---------- sounds: a few 8-bit effects, muted with the kit's sound toggle ---------- */
  let ac = null;
  const audio = () => {
    if (!(window.Kit?.Sound?.on ?? true)) return null;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; } catch { return null; }
  };
  const vol = () => (window.Kit?.Sound?.volume ?? 0.7) * 0.5;
  let hush = false; // true while silently rebuilding a screen on rewind
  function tone(freq, start, dur, type = "square", gain = 0.12, to = null) {
    if (hush) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + start, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * vol(), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(start, dur, gain = 0.2) {
    if (hush) return;
    const a = audio(); if (!a) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = gain * vol();
    s.connect(g).connect(a.destination); s.start(a.currentTime + start);
  }
  const SFX = {
    blip: () => tone(660, 0, 0.05, "square", 0.04),
    select: () => tone(990, 0, 0.04, "square", 0.05),
    chaching: () => { tone(1318, 0, 0.06); tone(1760, 0.06, 0.18); noise(0.02, 0.08, 0.08); },
    buzzer: () => { tone(98, 0, 0.55, "sawtooth", 0.16); tone(104, 0, 0.55, "square", 0.08); },
    tick: () => tone(880, 0, 0.03, "square", 0.05),
    ding: () => { tone(1568, 0, 0.3, "triangle", 0.14); tone(2093, 0.08, 0.3, "triangle", 0.08); },
    caught: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.25, "square", 0.08)),
    missed: () => { tone(330, 0, 0.18, "triangle", 0.05); tone(247, 0.16, 0.35, "triangle", 0.05); },
    stamp: () => { noise(0, 0.08, 0.06); tone(90, 0, 0.14, "triangle", 0.06, 50); },
    fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.4, "square", 0.08)),
    sad: () => [392, 370, 349, 330].forEach((f, i) => tone(f, i * 0.22, 0.3, "triangle", 0.12)),
  };

  /* ---------- game state: the room's answers decide p ---------- */
  const START_P = 0.62, DROP = 0.4, FDA = 0.05, K = TRICKS.length;
  const answers = TRICKS.map(() => null); // null, or { pick, ok }
  const quizAnswers = QUIZZES.map(() => null);
  const caughtUpTo = (k) => answers.slice(0, k).filter((a) => a && a.ok).length;
  const pBefore = (k) => answers.slice(0, k).reduce((p, a) => (a && a.ok ? p : p * DROP), START_P);
  const pAfter = (k) => (answers[k] && answers[k].ok ? pBefore(k) : pBefore(k) * DROP);
  const pFinal = () => pBefore(K);
  const approved = () => pFinal() < FDA;

  /* questions the freeze overlay can show: one per trick, plus the closing quiz */
  const itemFor = (b) => (b.kind === "quiz"
    ? { ...QUIZZES[b.qi], get: () => quizAnswers[b.qi], set: (v) => (quizAnswers[b.qi] = v), scored: false }
    : { q: TRICKS[b.trick].q, choices: TRICKS[b.trick].choices, answer: TRICKS[b.trick].answer, why: TRICKS[b.trick].why, get: () => answers[b.trick], set: (v) => (answers[b.trick] = v), scored: true, k: b.trick });

  /* ---------- the beat list ---------- */
  const beats = [];
  const push = (b) => beats.push(b);
  push({ kind: "title", build: scenes.title });
  push({ kind: "pitch", speaker: "liz", text: "Ragus is <mark>pure sugar</mark>. I just need p under .05.", build: scenes.pitch });
  push({ kind: "rules", speaker: "inspector", text: "I'm on her trial's <mark>safety board</mark>. Help me catch her.", build: scenes.rules });
  TRICKS.forEach((t, k) => {
    t.scheme.forEach((s, j) => push({ kind: "scheme", trick: k, first: j === 0, last: j === t.scheme.length - 1, speaker: "liz", text: s.text, build: s.build }));
    const last = t.scheme[t.scheme.length - 1];
    push({ kind: "freeze", trick: k, build: last.build, still: true });
    push({ kind: "flag", trick: k, speaker: t.sayBy || "inspector", text: t.say, build: t.flagBuild || last.build, still: !t.flagBuild });
    (t.after || []).forEach((l) => push({ kind: "lesson", trick: k, speaker: l.speaker, text: l.text, build: l.build }));
  });
  push({ kind: "valuation", when: approved, speaker: "liz", text: "Nobody will <mark>ever</mark> check.", build: scenes.valuation });
  push({ kind: "phase4", when: approved, speaker: "gayed", text: "“If a drug has a very rare but very serious side effect, when is it most likely to get caught? Usually in <mark>phase four</mark>.” “No matter how big your phase three is.”", build: scenes.phase4 });
  push({ kind: "shutdown", when: approved, speaker: "liz", text: "I'd like to plead... <mark>noninferior</mark>.", build: scenes.shutdown });
  push({ kind: "rejected", when: () => !approved(), speaker: "liz", text: "Rejected?! This is <mark>so unfair</mark>.", build: scenes.rejected });
  push({ kind: "summary", speaker: "inspector", text: "That's the whole case.", build: (r, c) => scenes.summary(r, c, answers) });
  QUIZZES.forEach((q, qi) => push({ kind: "quiz", qi, build: (r, c) => scenes.quizScene(r, c, qi), still: true }));
  push({ kind: "giveaway", build: scenes.giveaway });

  const visible = (i) => !beats[i].when || beats[i].when();
  function pOf(b) {
    const k = b.trick;
    switch (b.kind) {
      case "scheme": return b.last ? pBefore(k) * DROP : pBefore(k);
      case "freeze": case "flag": case "lesson": return pAfter(k);
      case "valuation": case "phase4": case "rejected": return pFinal();
      default: return START_P;
    }
  }
  function flagsShown(b) {
    if (b.trick == null) return ["title", "pitch", "rules"].includes(b.kind) ? 0 : K;
    return b.kind === "flag" || b.kind === "lesson" ? b.trick + 1 : b.trick;
  }

  /* ---------- meter ---------- */
  const tube = $("tube"), fill = $("fill"), pval = $("pval");
  const FLOOR = 0.0001;
  const pos = (v) => Math.min(100, Math.max(0, (Math.log10(v) / Math.log10(FLOOR)) * 100));
  [[1, "1"], [0.1, ".1"], [0.01, ".01"], [0.001, ".001"], [0.0001, ".0001"]].forEach(([v, l]) => {
    const t = E("span", "tick", "", l); t.style.top = pos(v) + "%"; tube.append(t);
  });
  const fda = E("div", "fda", "", "<span>FDA .05</span>"); fda.style.top = pos(FDA) + "%"; tube.append(fda);
  const rider = E("div", "rider"); rider.append(P("pill", 2.3)); tube.append(rider);
  let shownP = START_P;
  const fmt = (v) => (v < 0.001 ? "<.001" : v >= 0.1 ? v.toFixed(2) : v.toFixed(3));
  function setP(v, animate) {
    const top = pos(v) + "%";
    [fill, rider].forEach((n) => (n.style.transition = animate ? "" : "none"));
    fill.style.top = top; rider.style.top = top;
    if (!animate) { void fill.offsetWidth; [fill, rider].forEach((n) => (n.style.transition = "")); }
    pval.textContent = "p = " + fmt(v);
    const crossed = animate && v < FDA && shownP >= FDA;
    pval.classList.toggle("low", v < FDA);
    if (crossed) { pval.classList.remove("blinking"); void pval.offsetWidth; pval.classList.add("blinking"); }
    shownP = v;
    return crossed;
  }

  /* ---------- red flag pile ---------- */
  const slots = $("slots"), flagCount = $("flagCount");
  const slotEls = TRICKS.map((t) => { const s = E("div", "slot"); s.dataset.tip = t.flag; s.dataset.tipSide = "left"; slots.append(s); return s; });
  function setPile(n, popLast) {
    slotEls.forEach((s, i) => {
      const a = answers[i];
      s.className = "slot" + (i < n ? " on" + (a && a.ok ? " caught" : " missed") : "") + (popLast && i === n - 1 ? " pop" : "");
      s.innerHTML = "";
      if (i < n) { s.append(P("flag", 2, a && a.ok ? {} : { r: "#8b93a6" })); s.append(E("b", "", "", String(i + 1))); }
    });
    flagCount.textContent = n ? `CAUGHT ${caughtUpTo(Math.min(n, K))} OF ${n}` : "RED FLAGS";
  }

  /* ---------- dialogue with typewriter ---------- */
  const dialog = $("dialog"), portrait = $("portrait"), who = $("who"), line = $("line"), more = $("more");
  const SPEAKERS = {
    liz: { name: "LIZ HOMES, FOUNDER OF THERANOPE", sprite: () => P("liz", 8.4) },
    inspector: { name: "INSPECTOR RANDY MIZE, DSMB", sprite: () => P("inspector", 8.4) },
    gayed: { name: "DR. GAYED, IN LECTURE", sprite: () => P("gayed", 8.4) },
  };
  let typing = null;
  function say(speaker, html, animate) {
    if (typing) { clearInterval(typing.id); typing = null; }
    dialog.hidden = !speaker;
    if (!speaker) return;
    const s = SPEAKERS[speaker];
    who.textContent = s.name;
    portrait.innerHTML = ""; portrait.append(s.sprite());
    dialog.dataset.who = speaker;
    line.innerHTML = html;
    if (!animate || !prefs.typing) { more.hidden = false; portrait.classList.remove("talk"); return; }
    const nodes = [], walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push({ n: walker.currentNode, full: walker.currentNode.nodeValue });
    nodes.forEach((o) => (o.n.nodeValue = ""));
    const cur = E("span", "cursor"); line.append(cur);
    more.hidden = true; portrait.classList.add("talk");
    let ni = 0, ci = 0, count = 0;
    const id = setInterval(() => {
      for (let k = 0; k < 2; k++) {
        if (ni >= nodes.length) { finish(); return; }
        const o = nodes[ni];
        ci++; count++; o.n.nodeValue = o.full.slice(0, ci);
        if (ci >= o.full.length) { ni++; ci = 0; }
      }
      if (count % 8 === 0) SFX.blip();
    }, 20);
    const finish = () => { clearInterval(id); nodes.forEach((o) => (o.n.nodeValue = o.full)); cur.remove(); more.hidden = false; portrait.classList.remove("talk"); typing = null; };
    typing = { id, finish };
  }

  /* ---------- freeze: multiple choice under the evidence ---------- */
  let sel = null, item = null;
  const opts = $("opts"), verdict = $("verdict");
  function startFreeze(it, animate, label) {
    stopFreeze();
    item = it;
    const a = it.get();
    $("freezeWord").textContent = label;
    $("freezeQ").textContent = it.q;
    opts.innerHTML = ""; opts.classList.remove("explained"); stage.classList.remove("answered");
    it.choices.forEach((c, i) => {
      const b = E("button", "opt", "", `<span class="k">${"ABCD"[i]}</span><span>${c}</span>`);
      b.type = "button";
      b.addEventListener("click", (e) => { e.stopPropagation(); if (!item.get()) { sel = i; paintOpts(); lock(i); } });
      b.addEventListener("mouseenter", () => { if (!item.get()) { sel = i; paintOpts(); } });
      opts.append(b);
    });
    sel = a ? a.pick : null;
    freeze.hidden = false;
    freeze.classList.toggle("locked", !!a);
    paintOpts();
    if (animate && !a) SFX.buzzer();
  }
  // after locking: the room's wrong pick (if any) and the right answer, each with why
  function explainOpts(a) {
    opts.innerHTML = ""; opts.classList.add("explained"); stage.classList.add("answered");
    const row = (i, ok, tag) => {
      const r = E("div", "opt " + (ok ? "right" : "wrong"));
      r.innerHTML = `<span class="k">${"ABCD"[i]}</span><span class="ex"><b>${tag}: ${item.choices[i]}</b><small>${item.why ? item.why[i] : ""}</small></span>`;
      opts.append(r);
    };
    if (a.pick != null && !a.ok) row(a.pick, false, "Your pick");
    row(item.answer, true, a.ok ? "Your pick, correct" : "Answer");
  }
  function paintOpts() {
    if (!item) return;
    const a = item.get();
    if (a) { explainOpts(a); }
    if (!a) [...opts.children].forEach((b, i) => { b.className = "opt" + (sel === i ? " sel" : ""); });
    verdict.hidden = !a;
    if (a) {
      verdict.className = "verdict " + (a.ok ? "ok" : "bad");
      verdict.textContent = item.scored ? (a.ok ? "CAUGHT! BLOCKED" : a.pick == null ? "NO ANSWER: SHE GOT AWAY" : "SHE GOT AWAY WITH IT") : (a.ok ? "CORRECT" : "NOT QUITE");
    }
    const ex = document.getElementById("quizExplain");
    if (ex && item.explain && a) ex.innerHTML = item.explain;
  }
  function lock(i) {
    if (!item || item.get()) return;
    item.set({ pick: i, ok: i === item.answer });
    freeze.classList.add("locked");
    paintOpts();
    const ok = item.get().ok;
    if (ok) SFX.caught(); else SFX.missed();
    if (item.scored && ok) setP(pAfter(item.k), true);
  }
  function stopFreeze() { stage.classList.remove("answered");  freeze.hidden = true; item = null; }
  const freezeOpen = () => !!item && !item.get();

  /* ---------- bust: a red-flag banner over the framed evidence ---------- */
  function bustFrame(b, ctx) {
    const t = TRICKS[b.trick], a = answers[b.trick], ok = a && a.ok;
    const frame = E("div", "evidence");
    scene.append(frame);
    try { b.build(frame, ctx); } catch (e) { console.error("evidence", b.trick, e); }
    const banner = E("div", "banner" + (ok ? " caught" : " missed"));
    banner.append(P("flag", 3.2, ok ? {} : { r: "#8b93a6" }));
    banner.append(E("div", "banner-text", "", `<small>RED FLAG ${b.trick + 1}</small><strong>${t.flag}</strong>`));
    banner.append(E("span", "banner-chip", "", ok ? "CAUGHT" : "MISSED"));
    scene.append(banner);
    if (ctx.anim) {
      banner.animate([{ transform: "translateY(-100%)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.25,.9,.3,1)" });
      SFX.stamp();
    }
  }

  /* ---------- case title card: Liz reacts to how the last case went ---------- */
  const CAUGHT_REACT = ["Fine. You caught one.", "Lucky guess.", "Ugh. Plan B.", "That one didn't count.", "Okay. New idea."];
  const MISSED_REACT = ["Ha! Nobody noticed.", "Too easy.", "Another one slips by.", "Are you even looking?", "Science!"];
  let intro = null;
  function showCaseCard(k, then) {
    const prev = k > 0 ? answers[k - 1] : null;
    const mad = !!(prev && prev.ok);
    const react = k === 0 ? "Watch closely." : (mad ? CAUGHT_REACT : MISSED_REACT)[k % 5];
    const card = E("div", "casecard");
    const who = E("div", "cc-liz");
    who.append(P(mad ? "lizMad" : "liz", 15));
    who.append(E("div", "cc-bubble", "", react));
    const t = TRICKS[k];
    const steps = PHASE_STEPS.map((p, i) => `<span class="${i === t.phase ? "on" : i < t.phase ? "past" : ""}">${p}</span>`).join("");
    const txt = E("div", "cc-text", "", `<small>CASE ${k + 1} OF ${K}</small><strong class="display">${t.title.toUpperCase()}</strong>
      <div class="cc-phases">${steps}</div><div class="cc-line">${t.line}</div>${t.note ? `<div class="cc-note">${t.note}</div>` : ""}`);
    card.append(who, txt, E("div", "cc-next", "", "&#9654;"));
    stage.append(card);
    dialog.hidden = true;
    card.animate([{ transform: "translateX(100%)" }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.25,.9,.3,1)" });
    if (mad) SFX.missed(); else SFX.chaching();
    let done = false;
    const finish = () => {
      if (done) return; done = true; intro = null;
      const out = card.animate([{ transform: "none" }, { transform: "translateX(-100%)" }], { duration: 300, easing: "cubic-bezier(.5,0,.75,0)" });
      out.onfinish = () => card.remove();
      setTimeout(() => card.remove(), 450); // in case the browser pauses animations
      then();
    };
    intro = { finish, card };
  }

  /* ---------- rendering a beat ---------- */
  let cur = 0, timers = [], clicks = []; // clicks: animation steps waiting for the presenter
  let played = 0, ffwd = false;           // played: clicks already used on this screen
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const finishAnimations = () => document.getAnimations().forEach((a) => { try { if (a.effect?.getTiming().iterations !== Infinity) a.finish(); } catch {} });
  // rewind: "last" pauses just before the screen's final animation; a number replays that many first
  function render(i, animate, rewind) {
    const restoring = rewind != null;
    if (restoring) { animate = true; hush = true; }
    clearTimers(); stopFreeze(); clicks = []; played = 0;
    if (intro) { intro.card.remove(); intro = null; }
    const b = beats[i];
    scene.innerHTML = "";
    stage.dataset.kind = b.kind;
    setPile(flagsShown(b), animate && b.kind === "flag");
    $("pBeat").textContent = `${i + 1}/${beats.length}`;
    $("pCase").textContent = b.trick != null ? `CASE ${b.trick + 1} OF ${K}: ${TRICKS[b.trick].title.toUpperCase()}` : b.kind === "quiz" ? `QUIZ ${b.qi + 1} OF ${QUIZZES.length}` : "";
    const play = () => {
      const still = !animate || b.still;
      const ctx = { anim: !still, step: b.kind, later: (ms, fn) => { if (still || ffwd) { fn(); return; } timers.push(setTimeout(fn, ms)); },
        click: still ? null : (fn) => clicks.push(fn) };
      if (b.kind === "flag") bustFrame(b, ctx);
      else if (b.kind === "freeze" || b.kind === "quiz") {
        const frame = E("div", "evidence ask"); scene.append(frame);
        try { b.build(frame, ctx); } catch (e) { console.error("scene", b.kind, b.trick, e); }
      } else { try { b.build(scene, ctx); } catch (e) { console.error("scene", b.kind, b.trick, e); } }

      const target = pOf(b), prevP = b.kind === "scheme" ? pBefore(b.trick) : shownP; // a case always starts from p before it
      if (b.kind === "scheme" && animate && target < prevP) {
        // Liz's claim lands on the last click: the pill drops down the meter
        setP(prevP, false);
        clicks.push(() => { const crossed = setP(target, true); SFX.chaching(); if (crossed) timers.push(setTimeout(SFX.fanfare, 1200)); });
      } else setP(target, animate && b.kind !== "title");

      say(b.speaker, b.text, animate && !restoring);
      if (b.kind === "freeze") startFreeze(itemFor(b), animate, `RED FLAG ${b.trick + 1}`);
      if (b.kind === "quiz") startFreeze(itemFor(b), animate, `QUIZ ${b.qi + 1} OF ${QUIZZES.length}`);
      if (b.kind === "valuation" && animate) SFX.fanfare();
      if ((b.kind === "shutdown" || b.kind === "rejected" || b.kind === "phase4") && animate) SFX.sad();
      if (b.kind === "giveaway" && animate) SFX.fanfare();
      if (restoring) {
        const n = Math.max(0, rewind === "last" ? clicks.length - 1 : Math.min(rewind, clicks.length - 1));
        ffwd = true;
        for (let k = 0; k < n; k++) clicks.shift()();
        ffwd = false;
        played = n;
        finishAnimations();
        if (typing) typing.finish();
        hush = false;
      }
    };
    if (b.kind === "scheme" && b.first && animate && !restoring) showCaseCard(b.trick, play);
    else play();
    hush = false;
  }

  /* ---------- navigation ---------- */
  let startedAt = null;
  function go(i, animate) {
    i = Math.max(0, Math.min(beats.length - 1, i));
    cur = i;
    if (i > 0 && !startedAt) startedAt = Date.now();
    render(i, animate);
  }
  function step(dir) { let i = cur + dir; while (i >= 0 && i < beats.length && !visible(i)) i += dir; return i; }
  function next() {
    if (intro) { intro.finish(); return; }
    if (typing) { typing.finish(); return; }
    if (clicks.length) { clicks.shift()(); played++; return; }
    if (freezeOpen()) { lock(sel); return; } // locks the highlighted choice, or counts as no answer
    const i = step(1);
    if (i < beats.length) go(i, true); else window.Kit?.play?.("limit");
  }
  // R: clear the room's answer to the current case (or quiz question) and go back to its question
  function resetQuestion() {
    const b = beats[cur];
    if (b.kind === "quiz") { quizAnswers[b.qi] = null; go(cur, true); return; }
    if (b.trick == null || !["freeze", "flag", "lesson"].includes(b.kind)) return;
    answers[b.trick] = null;
    go(beats.findIndex((x) => x.kind === "freeze" && x.trick === b.trick), true);
  }
  // ←: step back to just before the most recent animation, paused; → replays it
  function prev() {
    if (intro) { intro.card.remove(); intro = null; }
    else if (played > 0) { render(cur, true, played - 1); return; }
    const i = step(-1);
    if (i < 0) return;
    cur = i;
    render(i, true, "last");
  }
  function moveSel(dx, dy) {
    if (sel == null) sel = 0;
    else { let c = sel % 2, r = (sel / 2) | 0; c = (c + dx + 2) % 2; r = (r + dy + 2) % 2; sel = r * 2 + c; }
    SFX.select(); paintOpts();
  }

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$("casefile").hidden) { if (e.key === "Escape" || e.key.toLowerCase() === "c") { e.preventDefault(); toggleCase(false); } return; }
    if (document.querySelector(".settings:not([hidden])")) return;
    const k = e.key, lk = k.toLowerCase();
    if (freezeOpen()) {
      const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (moves[k]) { e.preventDefault(); moveSel(...moves[k]); return; }
      const idx = k.length === 1 ? ("abcd".includes(lk) ? "abcd".indexOf(lk) : "1234".indexOf(k)) : -1;
      if (idx >= 0) { e.preventDefault(); sel = idx; SFX.select(); paintOpts(); return; }
      if (k === " " || k === "Enter" || k === "PageDown") { e.preventDefault(); lock(sel); return; }
      if (k === "PageUp" || k === "Backspace") { e.preventDefault(); prev(); return; }
    }
    if (lk === "r") { resetQuestion(); return; }
    if (lk === "n") { e.preventDefault(); next(); return; }
    if (lk === "p") { e.preventDefault(); prev(); return; }
    if (["ArrowRight", " ", "PageDown", "Enter", "ArrowDown"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace", "ArrowUp"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0, false);
    else if (k === "End") go(beats.length - 1, false);
    else if (lk === "f") fullscreen();
    else if (lk === "t") { prefs.presenter = !prefs.presenter; savePrefs(); $("presenter").hidden = !prefs.presenter; }
    else if (lk === "c") toggleCase(true);
    else if (lk === "m") window.Kit?.Sound?.toggle?.();
    else if (k === ",") settingsPanel?.toggle();
  });
  stage.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-case]")) { toggleCase(true); return; }
    if (!freezeOpen()) next();
  });
  $("nextBtn").addEventListener("click", next);
  $("prevBtn").addEventListener("click", prev);
  $("fsBtn").addEventListener("click", fullscreen);
  $("caseBtn").addEventListener("click", () => toggleCase(true));
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }


  $("presenter").hidden = !prefs.presenter;
  setInterval(() => {
    if (!startedAt) return;
    const s = Math.floor((Date.now() - startedAt) / 1000);
    const el = $("pTime"); el.textContent = `${(s / 60) | 0}:${String(s % 60).padStart(2, "0")} / 10:00`;
    el.classList.toggle("late", s > 600);
  }, 500);

  /* ---------- settings panel ---------- */
  let settingsPanel = null;
  function initSettings() {
    if (!window.Kit?.settings) return;
    const clear = E("button", "btn", "", "Clear");
    clear.addEventListener("click", () => { answers.fill(null); quizAnswers.fill(null); go(0, false); window.Kit?.toast?.("Answers cleared", "info"); });
    settingsPanel = Kit.settings({
      button: $("settingsBtn"),
      title: "Presenter settings",
      look: false,
      sound: true,
      groups: [{ title: "Show", rows: [
        { icon: "type", label: "Typewriter text", text: true, toggle: { value: prefs.typing, onChange: (v) => { prefs.typing = v; savePrefs(); } } },
        { icon: "monitor", label: "Presenter clock (T)", text: true, toggle: { value: prefs.presenter, onChange: (v) => { prefs.presenter = v; savePrefs(); $("presenter").hidden = !v; } } },
        { icon: "reset", label: "Clear the room's answers", text: true, el: clear },
      ] }],
    });
  }

  /* ---------- Case File page ---------- */
  function buildCase() {
    const host = $("casefile");
    host.innerHTML = "";
    const wrap = E("div", "cf-wrap");
    const head = E("div", "cf-head");
    const fi = P("inspector", 4.4); fi.style.height = "72px"; head.append(fi);
    const h = E("div", "", "flex:1 1 360px;display:grid;gap:8px;");
    h.append(E("h1", "", "", "THE THERANOPE CASE FILE"), E("p", "", "", "Every trick, what it broke, the fix, and where to read more. Slide numbers point to the course decks."));
    head.append(h);
    const close = E("button", "btn cf-close", "", "Back to the show"); close.title = "Close (Esc)";
    close.addEventListener("click", () => toggleCase(false));
    head.append(close);
    wrap.append(head);
    const grid = E("div", "cf-grid");
    TRICKS.forEach((t, i) => {
      const c = E("article", "cf-card");
      c.innerHTML = `<header><b>FLAG ${i + 1}</b><span>${t.title.toUpperCase()}</span></header>
        <h2>${t.bust.broke}</h2>
        <div class="lbl">THE FIX</div><ul>${t.bust.fix.map((f) => `<li>${f}</li>`).join("")}</ul>
        <p class="memo">${t.bust.memo}</p>
        <div class="lbl">READ MORE</div>
        <ul class="refs">${t.refs.map(([l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${l}</a></li>`).join("")}<li class="deck">${t.slides}</li></ul>`;
      grid.append(c);
    });
    EXTRAS.forEach((x) => {
      const c = E("article", "cf-extra");
      c.innerHTML = `<h2>${x.title}</h2><ul>${x.items.map((s) => `<li>${s}</li>`).join("")}</ul>`;
      grid.append(c);
    });
    wrap.append(grid);
    host.append(wrap);
  }
  function toggleCase(open) {
    const host = $("casefile");
    if (open) { buildCase(); host.hidden = false; host.scrollTop = 0; window.Kit?.play?.("open"); if (location.hash !== "#case-file") history.replaceState(null, "", "#case-file"); }
    else { host.hidden = true; window.Kit?.play?.("close"); if (location.hash) history.replaceState(null, "", location.pathname); }
  }
  window.addEventListener("hashchange", () => toggleCase(location.hash === "#case-file"));

  /* ---------- start ---------- */
  // start within about a second even if the web fonts are slow; redraw once they arrive (canvas text uses them)
  let booted = false;
  const boot = () => { if (booted) return; booted = true; initSettings(); go(0, false); if (location.hash === "#case-file") toggleCase(true); };
  const fontsReady = document.fonts?.ready || Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1000))]).then(boot);
  fontsReady.then(() => { if (booted && !typing && !intro && !freezeOpen()) render(cur, false); else boot(); });
  window.Show = { beats, answers, go: (i) => go(i, false), get cur() { return cur; }, pFinal };
})();
