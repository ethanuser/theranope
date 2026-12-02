/* Pixel sprites for The Ragus Heist. Each sprite is rows of palette letters; "." is empty.
   Sprite.img(name, scale, overrides) returns an <img> with crisp pixel scaling. */
(function () {
  const PAL = {
    k: "#111a2b", // outline
    B: "#16325c", // navy
    b: "#2a5a96",
    O: "#e8a33d", // Ragus amber
    o: "#f2c98a",
    w: "#fbf8f2",
    g: "#b9c0cc",
    G: "#7d8798",
    s: "#ffd9bf", // skin
    p: "#ff8fa8", // blush
    e: "#111a2b", // eyes
    h: "#7a4a2a", // brown hair
    d: "#2d2a3e", // dark hair
    y: "#ffcf3f", // gold
    t: "#d9a866", // trench coat
    T: "#8a5a32", // hat
    m: "#6b3f22", // mustache
    r: "#e8434b",
    q: "#c6e6a4", // sick skin
    c: "#a7b0bd", // sweat / glint
    X: "#e8a33d", // shirt color, set per patient
    l: "#f4d488", // blonde
    R: "#c8323c", // lipstick
  };

  const S = {
    student: [
      "................",
      ".....kkkkkk.....",
      "...kkhhhhhhkk...",
      "..khhhhhhhhhhk..",
      ".khhhhhhhhhhhhk.",
      ".khhhsssssshhhk.",
      ".khsssssssssshk.",
      ".kssewssssewssk.",
      ".ksseesssseessk.",
      ".kppssssssssppk.",
      "..ksssskkssssk..",
      "...kksssssskk...",
      "..kwwwBBBBwwwk..",
      ".kwwwwOBBOwwwwk.",
      ".kswwwBOOBwwwsk.",
      "..kwwwBBBBwwwk..",
      "...kBBBkkBBBk...",
      "...kkkk..kkkk...",
    ],
    boss: [
      "................",
      ".....kkkkkk.....",
      "...kkddddddkk...",
      "..kddddddddddk..",
      ".kddddddddddddk.",
      ".kddssssssssddk.",
      ".kdssssssssssdk.",
      ".kskkkkkkkkkksk.",
      ".kskckkkkkckksk.",
      ".kppssssssssppk.",
      "..kssssskkkssk..",
      "...kksssssskk...",
      "..kBBBwyywBBBk..",
      ".kBBBBwyywBBBBk.",
      ".ksBBBByyBBBBsk.",
      "..kBBBByyBBBBk..",
      "...kBBBkkBBBk...",
      "...kkkk..kkkk...",
    ],
    inspector: [
      ".....kkkkkk.....",
      "....kTTTTTTk....",
      "...kTTTTTTTTk...",
      "..kOOOOOOOOOOk..",
      "kkTTTTTTTTTTTTkk",
      ".kgssssssssssgk.",
      ".kssssssssssssk.",
      ".kssewssssewssk.",
      ".ksseesssseessk.",
      ".kpsmmmmmmmmspk.",
      "..kssssssssssk..",
      "...kksssssskk...",
      "..ktttwOOwtttk..",
      ".kttttwOOwttttk.",
      ".kstttttyttttsk.",
      "..ktttttyttttk..",
      "...kBBBkkBBBk...",
      "...kkkk..kkkk...",
    ],
    ragus: [
      "...kkkkkkkk...",
      "..kwwwwwwwwk..",
      "..kgwgwgwgwk..",
      "..kkkkkkkkkk..",
      ".kOOOOOOOOOOk.",
      "kOOOOOOOOOOOOk",
      "kOwwwwwwwwwwOk",
      "kOwewwwwwwewOk",
      "kOwewwwwwwewOk",
      "kOwpwwkkwwpwOk",
      "kOwwwwwwwwwwOk",
      "kOOOOOOOOOOOOk",
      "kOOOOOOOOOOOOk",
      ".kOOOOOOOOOOk.",
      "..kkkkkkkkkk..",
    ],
    pill: [
      "..kkkkkkkk..",
      ".kwwwwwOOOOk",
      "kwwewwwOeOOk",
      "kwwwwkkOOOOk",
      ".kwwwwwOOOOk",
      "..kkkkkkkk..",
    ],
    patient: [
      "..kkkk..",
      ".kssssk.",
      ".kessek.",
      ".kpsspk.",
      "..kkkk..",
      ".kXXXXk.",
      "kXXXXXXk",
      "ksXXXXsk",
      ".kXkkXk.",
      ".kk..kk.",
    ],
    envelope: [
      "kkkkkkkkkkkk",
      "kwkwwwwwwkwk",
      "kwwkwwwwkwwk",
      "kwwwkwwkwwwk",
      "kwwwwrrwwwwk",
      "kwwwwrrwwwwk",
      "kwwwwwwwwwwk",
      "kkkkkkkkkkkk",
    ],
    envOpen: [
      ".kkkkkkkkkk.",
      "kwwwwwwwwwwk",
      "kwkkkkkkkkwk",
      "kwkXXXXXXkwk",
      "kwkXXXXXXkwk",
      "kwkkkkkkkkwk",
      "kwwwwwwwwwwk",
      "kkkkkkkkkkkk",
    ],
    magnifier: [
      "..kkkk....",
      ".kccwck...",
      "kccwccck..",
      "kcccccck..",
      ".kcccck...",
      "..kkkkTk..",
      "......TTk.",
      ".......TTk",
      "........kk",
    ],
    sweat: [".c.", "ccc", "ccc", ".c."],
    folder: [
      "kkkkk.........",
      "kyyyykkkkkkkkk",
      "kyyyyyyyyyyyyk",
      "kyyyyyyyyyyyyk",
      "kyyyyyyyyyyyyk",
      "kyyyyyyyyyyyyk",
      "kyyyyyyyyyyyyk",
      "kkkkkkkkkkkkkk",
    ],
    heart: [".kk.kk.", "kOOkOOk", "kOOOOOk", ".kOOOk.", "..kOk..", "...k..."],
    gayed: [
      "................",
      ".....kkkkkk.....",
      "...kksssssskk...",
      "..kssswssssssk..",
      ".kssssssssssssk.",
      ".kssssssssssssk.",
      ".ksGGGGGGGGGGsk.",
      ".ksGewGssGewGsk.",
      ".ksGeeGssGeeGsk.",
      ".ksGGGGssGGGGsk.",
      ".kspsssssssspsk.",
      "..kgsssmmsssgk..",
      "...kggggggggk...",
      "..kbbbbddbbbbk..",
      ".kbbbbbcdbbbbbk.",
      ".ksbbbbddbbbbsk.",
      "..kbbbbdcbbbbk..",
      "...kBBBkkBBBk...",
      "...kkkk..kkkk...",
    ],
    liz: [
      "......kkkk......",
      ".....kllllk.....",
      "....kkllllkk....",
      "..kkllllllllkk..",
      ".kllllllllllllk.",
      ".klllsssssslllk.",
      ".klsssssssssslk.",
      ".klsewssssewslk.",
      ".klseesssseeslk.",
      ".klpssssssssplk.",
      ".kllsssRRsssllk.",
      "..kllksssskllk..",
      "..kddddddddddk..",
      ".kddddddddddddk.",
      ".ksddddddddddsk.",
      "..kddddddddddk..",
      "...kdddkkdddk...",
      "...kkkk..kkkk...",
    ],
    lizMad: [
      "......kkkk......",
      ".....kllllk.....",
      "....kkllllkk....",
      "..kkllllllllkk..",
      ".kllllllllllllk.",
      ".klllsssssslllk.",
      ".klskksssskkslk.",
      ".klsewssssewslk.",
      ".klseesssseeslk.",
      ".klrssssssssrlk.",
      ".kllssskksssllk.",
      "..kllkksskkllk..",
      "..kddddddddddk..",
      ".kddddddddddddk.",
      ".ksddddddddddsk.",
      "..kddddddddddk..",
      "...kdddkkdddk...",
      "...kkkk..kkkk...",
    ],
    jogger: [
      "..kkkk..",
      ".krrrrk.",
      ".kessek.",
      ".kpsspk.",
      "..kkkk..",
      ".kXXXXk.",
      "kXXXXXXk",
      "ksXXXXsk",
      ".kXkkXk.",
      ".kk..kk.",
    ],
    onedrop: [
      "kkkkkkkkkkkkkk",
      "kwwwwwwwwwwwwk",
      "kwkkkkkkkkkkwk",
      "kwkcccccccckwk",
      "kwkcOcccccckwk",
      "kwkccccccOckwk",
      "kwkkkkkkkkkkwk",
      "kwwwwwwwwwwwwk",
      "kwwwwwkkwwwwwk",
      "kwwwwkrrkwwwwk",
      "kwwwwwwwwwwwwk",
      "kkkkkkkkkkkkkk",
    ],
    paper: [
      "kkkkkkk.",
      "kwwwwwkk",
      "kwkkkwwk",
      "kwwwwwwk",
      "kwkkkkwk",
      "kwwwwwwk",
      "kwkkkkwk",
      "kwwwwwwk",
      "kwkkkwwk",
      "kkkkkkkk",
    ],
    bag: [
      "...kkkk...",
      "....kk....",
      "..kkyykk..",
      ".kyyyyyyk.",
      "kyyyykyyyk",
      "kyyykkkyyk",
      "kyyyykyyyk",
      "kyyykkkyyk",
      ".kyyykyyk.",
      "..kkkkkk..",
    ],
    flag: [
      "kk......",
      "krrrrr..",
      "krrrrrrr",
      "krrrrrr.",
      "krrrrr..",
      "k.......",
      "k.......",
      "k.......",
      "kk......",
    ],
    candy: [
      "k......k",
      "kk.kk.kk",
      "kokOOkok",
      "kokOwkok",
      "kk.kk.kk",
      "k......k",
    ],
  };

  // skin and hair variety for the crew
  const CREW = [
    { h: "#7a4a2a", s: "#ffd9bf" },
    { h: "#2d2a3e", s: "#c98d62" },
    { h: "#e8b04a", s: "#ffe2cc" },
    { h: "#1f1a1a", s: "#8d5a3b" },
    { h: "#b5462a", s: "#ffd9bf" },
    { h: "#2d2a3e", s: "#e8b48f" },
  ];

  // per-sprite default colors (Dr. Gayed: tan skin, subtle stubble close to his skin tone, glasses, royal blue shirt, dotted tie)
  const DEFAULTS = {
    gayed: { s: "#d39d77", p: "#c4866a", g: "#bf9a85", G: "#9097a6", m: "#7a3b2a", b: "#2549b5", d: "#16161f", c: "#6fa8ff" },
  };
  const cache = new Map();
  function canvasFor(name, over = {}) {
    const key = name + JSON.stringify(over);
    if (cache.has(key)) return cache.get(key);
    const rows = S[name];
    const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d");
    const pal = { ...PAL, ...(DEFAULTS[name] || {}), ...over };
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === "." || !pal[ch]) return;
      x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1);
    }));
    cache.set(key, c);
    return c;
  }
  function img(name, scale = 4, over = {}) {
    const c = canvasFor(name, over);
    const i = new Image();
    i.src = c.toDataURL();
    i.width = c.width * scale; i.height = c.height * scale;
    i.className = "px";
    i.alt = "";
    return i;
  }
  function draw(ctx, name, x, y, scale = 1, over = {}) {
    const c = canvasFor(name, over);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, Math.round(x), Math.round(y), c.width * scale, c.height * scale);
  }

  window.Sprite = { PAL, S, CREW, img, draw, canvasFor };
})();
