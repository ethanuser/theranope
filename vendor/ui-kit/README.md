# ui-kit

Shared tokens and interface pieces for my static web apps, so tooltips, toasts, segmented controls, themes and sounds are built once instead of once per repo.

Plain CSS and vanilla JS. No build step, no modules, no dependencies.

## See it

```bash
python3 -m http.server 8765 --directory ~/Documents/GitHub/ui-kit
```

Then open http://localhost:8765/demo.html. The header has the theme and sound toggles and the settings panel; the Tokens card flips the whole page between rounded and square.

| File | What it is |
|---|---|
| `kit.css` | Tokens (spacing, type, color, motion), light, dark and auto themes, and component styles |
| `kit.js` | Behaviour, all on `window.Kit` |
| `demo.html` | Every component on one page |

## House rules the kit follows

- **Corners come from tokens.** Rounded by default (`--r-sm` 6px, `--r` 10px, `--r-lg` 16px, the same as ethanuser.github.io); set all three to 0 for a square app. Range inputs, checkboxes and switches follow the tokens too.
- **One light/dark button.** The sun/moon morph from ethanuser.github.io, not an Auto/Light/Dark control. Sound on/off works the same way.
- **No "·" or "•" separators.** Separate with gaps, columns, chips or icons. `.toolbar .sep` is a thin rule for icon toolbars.
- **Icons with tooltips over text.** `.icon-btn` plus `title="Undo (⌘Z)"` gives a styled tooltip with a key cap and an accessible name.
- **Options live in a settings panel.** `Kit.settings()` builds one, with the look and sound rows already in it.

## Use it in an app, step by step

1. Copy the kit into the app (command below). It lands in `vendor/ui-kit/`.
2. Add the two lines to the app's `<head>`, with `data-app` set to the app's name.
3. Set the app's look in its own CSS: `:root { --h: 205; }` for its hue, and `--r-sm: 0; --r: 0; --r-lg: 0;` if it should be square.
4. In the top bar, add `<button class="icon-btn" data-theme-toggle></button>` and `<button class="icon-btn" id="settingsBtn" title="Settings"><i data-icon="settings"></i></button>`.
5. Build the settings panel with `Kit.settings({ button: settingsBtn, groups: [...] })`, putting the app's own options in `groups`.
6. Use kit classes for new controls (`.btn`, `.icon-btn` with a `title`, `.seg`, `Kit.Dropdown`, `.switch`) and `Kit.toast(...)` for results. Delete the app's old copies as you replace them; each app's note below lists them.
7. When the kit changes, rerun the copy command in each app that should get the change.

## Import

Copy the folder into the app (no build step, so a copy is the simplest thing that works offline and on any host):

```bash
rsync -a --delete --exclude .git --exclude demo.html ~/Documents/GitHub/ui-kit/ path/to/app/vendor/ui-kit/
```

Then, in `<head>`:

```html
<link rel="stylesheet" href="vendor/ui-kit/kit.css">
<script src="vendor/ui-kit/kit.js" data-app="myapp"></script>
<link rel="stylesheet" href="style.css">   <!-- the app's own CSS comes after, so it can override tokens -->
```

- Load `kit.js` in `<head>` without `defer`, so the saved theme is applied before the first paint. It waits for the DOM by itself.
- `data-app` namespaces what is saved: `myapp.look` (mode, hue, font) and `myapp.sound` (on, volume) in `localStorage`.
- Rerun the `rsync` line to pick up kit changes. That is the whole update story.

## Override tokens per app

Every color is one `light-dark()` declaration, so a single override covers both themes. Put overrides after `kit.css`:

```css
:root {
  --h: 205;                       /* the app's hue: tints surfaces and accent (Tide) */
  --ac: .12;                      /* accent strength */
  --font: var(--font-plain);      /* or any stack */
  --ctl-h: 36px;                  /* taller controls */
  --accent: light-dark(#0b6fa4, #4ab6e6);   /* a fixed brand color instead of the hue */
}
```

Set the default hue without CSS by putting `data-hue="205"` on `<html>`; a saved choice from the settings panel wins over it. A dark-only app sets `data-theme="dark"` on `<html>` and leaves the mode row out of settings.

| Token group | Names |
|---|---|
| Spacing (4px steps) | `--s1` 4, `--s2` 8, `--s3` 12, `--s4` 16, `--s5` 20, `--s6` 24, `--s8` 32, `--s10` 40 |
| Type | `--t-xs` 11, `--t-sm` 12, `--t-md` 14, `--t-base` 15, `--t-lg` 20, `--t-xl` 28; `--font`, `--font-sans`, `--font-serif`, `--font-plain`, `--font-mono` |
| Color | `--bg`, `--panel`, `--panel2`, `--hover`, `--line`, `--line2`, `--text`, `--muted`, `--accent`, `--accent-bg`, `--accent-bg2`, `--accent-soft`, `--on-accent`, `--good`, `--warn`, `--bad`, `--bad-bg`, `--tip-bg`, `--tip-text`, `--thumb`; inputs `--h`, `--sc`, `--ac` |
| Motion | `--fast` 120ms, `--med` 200ms, `--slow` 320ms, `--ease`, `--spring` (overshoot, for icons), `--press` 0.96 (durations zeroed under reduced motion) |
| Shape and size | `--r-sm`, `--r`, `--r-lg` (radii), `--ctl-h`, `--icon`, `--icon-btn`, `--shadow-sm`, `--shadow-lg`, `--focus` |
| Layers | `--z-panel`, `--z-modal`, `--z-toast`, `--z-tip` |

`html[data-mode]` always holds the resolved mode (`light` or `dark`), for app CSS or canvas code that needs to know.

## Components

| Piece | Markup or call |
|---|---|
| Icons | `<i data-icon="sun"></i>` or `Kit.icon("sun")`. Add app icons with `Object.assign(Kit.ICONS, { name: '<path d="..."/>' })` before the DOM loads, or call `Kit.hydrateIcons()` after |
| Tooltips | any `title` or `data-tip`. `"Undo (⌘Z)"` shows a key cap, `"Due\t12\nNew\t30"` shows rows, `data-clip` shows only when text is cut off, `data-tip-side="top"` forces a side. Not shown on touch |
| Buttons | `.btn`, `.btn.primary`, `.btn.ghost`, `.btn.danger`; `Kit.busy(btn, true)`, `Kit.confirm(btn, "Saved")` |
| Icon buttons | `.icon-btn` (36px), `.icon-btn.sm`, `aria-pressed="true"` for on; group in `.toolbar` with `.sep`. `data-boop` springs the icon on hover (pose set by `--boop`) |
| Theme toggle | `<button class="icon-btn" data-theme-toggle data-key="D"></button>`. The kit fills in the morphing sun/moon, the tooltip ("Switch to dark (D)") and the click. Follows the system until used, then flips light and dark with a crossfade and a sound |
| Sound toggle | `<button class="icon-btn" data-sound-toggle></button>`. Waves fold away and a cross draws in when muted |
| Icon motion | State changes always animate. Hover play (rays turn, moon tips, waves ripple, boops) turns off with `html[data-motion="calm"]`, the "Playful icon motion" switch in settings, or reduced motion. Put `data-motion="calm"` on `<html>` to make calm an app's default |
| Press feedback | built in on every button (scale to `--press`); `Kit.replay(el, "shake")` or `"press"` for one-shots |
| Segmented | `new Kit.Segmented(el, { options: [{ value, label, icon?, text? }], value, onChange })`, or plain `.seg` markup with `role="radio" aria-checked` buttons (fires a `change` event). One highlight slides, measured, so options can differ in width. Arrow keys move. `.seg.full` stretches |
| Dropdown | `new Kit.Dropdown(el, { options: [{ value, label, icon?, sep?, action? }], value, onChange })`. A bottom sheet on phones |
| Toasts | `Kit.toast("Saved", "good")`; kinds `good`, `info`, `warn`, `bad`; `{ action: { label: "Undo", run } }`. Hover holds it, click dismisses, at most three |
| Progress | `Kit.progress(true/false)` for a top line (waits 140ms, counts nested loads); `.bar > i` with `--v: 62%` for a determinate bar |
| Inputs | `.input`, `aria-invalid="true"` plus `.field-note`; `input[type=range]` (filled automatically; `.hue` for a hue track); `.switch` (`<button class="switch" aria-checked="false">`, fires `change`); `input.check` |
| Surfaces | `.panel`, `.card`, `.chip`, `.chip.accent` |
| Theme | `Kit.Theme.toggle()`, `.mode = "auto" / "light" / "dark"`, `.hue`, `.font` (`sans`, `book`, `plain`), `.motion` (`lively`, `calm`), `.dark`, `.onChange(fn)`, `.fade(fn)` crossfades any change |
| Sounds | `Kit.play("toggle")`; `select`, `toggle`, `open`, `close`, `limit`, `start`, `pause`, `confirm`, `done`, `milestone`, `error`, `light`, `dark`. `Kit.Sound.on`, `.toggle()`, `.volume`. Segments, dropdowns, switches and confirmations already play theirs |
| Settings panel | see below |

### Settings panel

```js
const settings = Kit.settings({
  button: document.querySelector("#settingsBtn"),   // an .icon-btn with title="Settings (,)"
  groups: [{ title: "Study", rows: [
    { icon: "play",  label: "Autoplay", toggle: { value: true, onChange: (v) => ... } },
    { icon: "clock", label: "Session",  seg:    { options: [...], value: "25", onChange } },
    { icon: "sort",  label: "Order",    select: { options: [...], value: "due", onChange } },
    { icon: "volume-low", label: "Rate", range: { min: 0.5, max: 2, step: 0.1, value: 1, onInput } },
  ] }],
  look: true,    // light/dark toggle, theme swatches, hue, font, playful icon motion
  sound: true,   // sound toggle, volume
});
settings.show(); settings.hide(); settings.toggle();
```

Each row's label is its icon's tooltip, so the panel stays compact; add `text: true` to a row to also print the label. The panel floats top right on desktop and is a bottom sheet under 520px. Escape or a click outside closes it and returns focus.

## Migration notes

Nothing below has been done yet; each app still uses its own copy. Effort assumes one focused session.

### vidanki (`~/vidanki/static/`): small, about 1 to 2 hours
The kit grew out of this app, so names mostly match.
- `ui.js`: `Segmented`, `Dropdown`, icons and tooltips are all in the kit (`setValue` still works). Drop the file and use `Kit.Segmented`, `Kit.Dropdown`, `Kit.icon`. Move the extra icons (`replay10`, `forward10`, `volume-*` already exist) into `Kit.ICONS`.
- `sound.js`: replaced by `Kit.Sound` with `data-app="vidanki"`; the storage key `vidanki.sound` is the same, so saved settings carry over. Replace `Sound.play` with `Kit.play`.
- `theme.js`: replaced by `Kit.Theme`; `vidanki.look` carries over. Its Auto/Light/Dark control becomes the one `data-theme-toggle` button. Its themes (Hearth 45 to Rose 5) match the kit's. The `cozy` font maps to `sans`. The favicon tinting is app-specific; keep it in an `onChange` handler.
- `style.css`: delete the token block, radius tokens (`--r-*`), `.seg`, `.tip`, range, press and reduced-motion rules. Its `.seg` uses a `--n`/`--i` grid; the kit measures instead, so remove the fixed 64px columns. Keep video, scene and quiz styles. `[data-mode=light]` selectors still work.

### lastdone (`~/Documents/GitHub/lastdone/`): small, about 1 hour
A port of vidanki, so the same notes apply.
- `ui.js`: lines 1 to about 155 (Segmented, Dropdown, icons, tooltips) go. Keep the modal sheet-drag block at the bottom: the kit has no general modal yet. Its extra icons (`users`, `mail`, `logout`, `log-in`, `history`, `az`, `gauge`, `rows`, `rows-dense`, `bar`, `bulb`, `repeat` and others) move into `Kit.ICONS`.
- `sound.js`, `theme.js`: replaced, with `data-app="lastdone"` keeping saved settings. Its default hue is 75, which is the kit default.
- `style.css`: drop lines 1 to about 80 (tokens and light theme) and the `--r-*` radius tokens, which are rounded today.

### Incise (`~/Documents/GitHub/complete-anatomy/web/`): medium, about 2 to 3 hours
- `ui.js`: `initTooltips` and `initSegments` are the kit's tooltip and segment code; delete the file and its imports in `app.js`. Its truncated-text selector list (`.name, .dd-value, ...`) becomes `data-clip` on those elements.
- `icons.js`: anatomy and system icons are app-specific. Keep the file, or merge its `ICONS` into `Kit.ICONS`. `MARK` stays.
- `style.css`: hex, dark-only tokens (`--panel-2`, `--panel-3`, `--accent-2`, `--t-fast`, `--t-move`). Set `data-theme="dark"` and `data-hue` near its blue (about 230), then alias the old names (`--panel-2: var(--panel2)`, `--t-move: var(--med)`) or rename them. Delete the press rules (about lines 645 to 673), `.seg` thumb (704 to 708), `.tip` (712 to 716) and the range block (342 to 349).
- Build: `tools/build_site.py` copies all of `web/` to `dist/`, so `web/vendor/ui-kit/` comes along with no change (its README is skipped, which is fine).

### Universe Scales (`~/Documents/GitHub/universe-scales/`): large, half a day
- `js/feedback.js`: `toast`, `progress`, `confirm`, `busy`, `segmented` and `replay` map to `Kit.toast`, `Kit.progress`, `Kit.confirm`, `Kit.busy`, `.seg` and `Kit.replay`. Toast kinds rename `success`, `error`, `warning` to `good`, `bad`, `warn`. `ripple` and `crossfade` have no kit equivalent; keep them in the app or move them into the kit later.
- `css/app.css`: different token names (`--accent-color`, `--bg-primary`, `--space-*`, `--text-*`, `--motion-*`) and 58 `border-radius` declarations that break the sharp-corner rule. Alias the old names to kit tokens first, then remove radii. Its `[data-theme='dark']` switch already matches the kit's attribute.
- `.app-tooltip`, `.app-toast`, `.app-progress` and `.segment-thumb` styles go once the JS moves.

### Others found while surveying (not read closely)
- **ethanuser.github.io**: the source of the theme toggle, sound toggle, spring easing and boop. It is Jekyll with Bootstrap, so it keeps its own copies; if its icons change, port the change back here. `assets/js/theme.js` could later become `Kit.Theme`; small.
- **xray-screen** `src/sounds.js`, `soundpanel.js`: per-slot sounds from user files, more than the kit's synth sounds. Only the panel UI could move to `Kit.settings`; small to medium.
- **padmap** `dist/icons.js`: a build output; check its source before changing anything.
- radiordle and the other small apps had no shared UI files to replace; they can adopt the kit when next touched.
