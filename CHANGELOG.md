# Changelog

Notable changes to `@particle-academy/fancy-whiteboard`.

**BREAKING** marks anything that can stop working on upgrade. This package is
pre-1.0, so breaking changes land in MINOR releases — read those entries before
upgrading.

> Entries below **1.0** were reconstructed from git history when this file was
> introduced, so they summarise commit subjects rather than consumer impact.
> Everything from the next release onward is written by hand, in the same commit
> as the change.

---

## [Unreleased]

## [0.6.0] - 2026-12-22

### Security

- Patch the cross-spawn development dependency tree for GHSA-ghv9-86vm-4v8m on Windows; the published package is unchanged.

- Patch the Vite development dependency tree for GHSA-p4f5-76q4-ffq7; dev-server only; the published package is unchanged.

### Changed

- **Chrome colours read the kit-wide `--fancy-*` tokens.** Hex colours in this package's own chrome (panels, borders, text, focus and selection) now resolve through react-fancy's semantic roles (`--fancy-surface`, `--fancy-text-muted`, `--fancy-border-dark`, ...) or a `--fancy-p-*` primitive, with the same hex as the fallback. Package-local variables keep working and still win when set. **Nothing to do:** with no token set, every colour is unchanged. Document content, data colours and colours handed to a canvas or editor engine stay literal.
- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- Rebranded the display name to Fancy Dev Kit (README and package description). Package names, the npm scope, URLs and the `fancy-ui` MCP id are unchanged.
- **Docs:** `AGENTS.md` added: the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. `CONTRIBUTING.md` added for the contributor notes, with `CLAUDE.md` as a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.
- CI: re-pin org third-party allowlist to 2614224
- **A shape's label follows the theme too.** Its text reads `--fancy-text`, falling back to the grey it painted, the same as `.fw-shape` in `styles.css`. **Board content does not, by design:** the default ink a new stroke stores, and the outline, connector and cursor colours used when an item sets none, are defaults for data fields, so a shared board looks the same to every collaborator. They now live in one module, `src/board.colors.ts`, with their values unchanged, and a user's own colour still wins. **Nothing to do:** with no token set, every colour is unchanged (pixel-identical in a headless before/after).

## 0.5.2 — 2026-11-13

### Changed

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.

### Fixed

- **The sticky note's resize handle is a real control** (axe
  `aria-prohibited-attr`, lab run 601, K32). It was a `<div>` carrying
  `aria-label` with no role, so the name was ignored and no keyboard could reach
  it. It is now a `<button type="button">` named "Resize note"; arrow keys
  resize by 10px (Shift: 50px), clamped to `minWidth` / `minHeight`. The
  `.fw-sticky__resize` class is unchanged. Nothing to do on upgrade.
- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it — and this package puts breaking changes in MINOR releases and tells you in the README to read the entry before taking one. The instruction existed for the author, who has the file, and not for the consumer, who is the only one being instructed. Nothing for you to do; the file simply arrives from this release on.

### Security

- Update Vitest to 4.1.12 and patch the transitive undici development dependency for security fixes; dev toolchain only, nothing to do.

- `source-map-js` is pinned forward to `^1.2.2` via `overrides`. Versions up to
  1.2.1 allow an event-loop denial of service through indexed source-map section
  offsets, and it arrives here transitively through the build toolchain.
  **Nothing for a consumer to do, and no runtime change**: an npm package does
  not ship a lockfile, so this governs builds OF this repo, not anything
  installed FROM it. Recorded rather than left silent because the override it
  sits beside — `shell-quote` `^1.9.0`, added for an earlier advisory — was
  carried with no note of why, and had drifted back inside the vulnerable range
  before anyone looked.
- **Dev toolchain only — no runtime change, nothing for consumers to do.** The
  lockfile now resolves `vite` 8.3.5 (was 8.2.2), whose bundled
  `launch-editor` fixes GHSA-587h-7wmj-h5pm (HIGH, `fs.existsSync()` check
  bypassable on Windows), GHSA-698v-4r3x-3vcv (`escapeCmdArgs()` omits `%`
  escaping on Windows) and GHSA-r825-w8mm-5pxw (editor CLI flag
  misinterpretation). `vite` is only reached through the test/dev toolchain
  and the published package does not ship our lockfile, so the exposure was
  this repo's own dev server.

## 0.5.1 — 2026-09-13

### Removed

- **The `clsx` runtime dependency, which nothing used.** It was declared in
  `dependencies` from the initial scaffold, so every consumer installed it, and
  no file in this package has ever imported it — class names here are built
  without it. Its upstream (lukeed/clsx) has had no commit since 2024-06, which
  fails the suite's rule that third-party code must be actively maintained.

  The built `dist/` is **byte-identical** with and without it. A new test fails
  if any runtime dependency is declared that `src/` does not import at runtime.

  **What you must do:** nothing. If your own code imports `clsx` and was relying
  on this package to install it, add it to your own dependencies.

## 0.5.0 — 2026-08-20

### Fixed

- **`Drawing` now fills its container instead of pinning itself to 300x150.**

  It could never bootstrap. `measured` starts at `{ w: 0, h: 0 }`, so it rendered
  `width={w || undefined}` — no width attribute — so the `<svg>` fell back to the
  browser's default intrinsic size of **300x150**, so the ResizeObserver
  measured *that* and wrote it back as the real size. **It was measuring itself
  before anything had given it a size**, and then observing the element it had
  just frozen.

  The result: a pen surface stuck at 300px wide however much room it was given.
  Seen on the docs site at 300px inside a 1246px container — in a component whose
  own documentation says it "auto-measures its rendered size via ResizeObserver".

  The fix lets CSS size it (`100%` of its container when no explicit size is
  given) and measures the result, rather than deriving its layout size from a
  measurement of its own fallback. The `width` / `height` attributes are now set
  only when the caller supplies them.

  **What a consumer must DO:** nothing, unless you were relying on the 300x150 —
  which was the defect, not a default. If you want a fixed size, pass `width` and
  `height`; that opt-out is unchanged and is now also asserted. A `style` you
  pass still wins over the fill, so sizing it yourself keeps working.

  Found while making canvas previews full-width on the docs site: removing the
  card padding revealed that the component had not been filling the space it was
  already being given.

## 0.4.0 — 2026-08-07

### Added

- **`whiteboardLive` — this package's Live Contract**, plus `whiteboardKeys`
  for per-board query keys. Declares which events a host should broadcast to
  make a shared board converge, and which query keys each one invalidates.

  `fancy-query` is a **type-only** import, so this adds no dependency.

  Unlike the catalog contract this has no backend twin — the board's storage is
  the host's — so it is a statement of what to emit rather than a mirror of what
  we emit. Emit these names and the wiring is free.

  **Cursors and presence are deliberately NOT in it.** They fire once per mouse
  move, per participant. In a contract, a board with three people on it would
  re-fetch its items hundreds of times a minute and still show nothing new.
  Presence is a stream — render it from the transport (`<CursorLayer>`) and let
  the contract cover only the durable document. Same reason in-progress stroke
  points are absent while completed strokes are present.

  **What you must do:** nothing. Additive.

## 0.3.0 — 2026-08-07

### Changed

- **BREAKING — Node 22 is no longer supported.** `engines.node` moves from `>=22` to `>=22`.

  **What you must do:** on Node 22 or newer, nothing. Note npm only *warns* on an `engines` mismatch while **pnpm fails the install**, so this surfaces differently depending on your package manager. Node 18 is end-of-life and 20 is maintenance-only.

- **BREAKING — React 18 is no longer supported.** `peerDependencies.react` / `react-dom` are now `^19.0.0`.

  **What you must do:** on React 19, nothing. On React 18, stay on the previous release, or upgrade your app to 19 first.

  React 18 support was a claim nothing tested — every build and test in this package ran against 19, so the 18 half of the old range was never executed. An untested compatibility claim is worse than an absent one, because it reads as support.

### Why

These are the kit 0.5 platform floors, applied across every package at once so a consumer never has to resolve a mix. **No API changed, nothing was removed, nothing was renamed** — only what the package requires.

## 0.2.1 — 2026-06-02

- Maintenance only (1 internal commit).

## 0.2.0 — 2026-05-29

### Added

- adopt shared react-fancy StickyNote primitive (BREAKING)

## 0.1.9 — 2026-05-09

### Fixed

- drop always-truthy onChange check in click-to-edit branch (TS2774)

## 0.1.8 — 2026-05-09

### Added

- tweened motion + dark-class theming + cursor transitions

## 0.1.5 — 2026-05-08

### Fixed

- **Shape:** line and arrow honor drag direction via flipX/flipY

## 0.1.4 — 2026-05-08

### Added

- **Shape:** full basic kit — rect, rounded-rect, ellipse, diamond, triangle, line, arrow

## 0.1.3 — 2026-05-08

### Added

- click-to-edit sticky notes; auto-measure Drawing layer

## 0.1.2 — 2026-05-08

### Added

- **StickyNote:** drag from anywhere, double-click to edit, resize handle; fix(Drawing): transparent hit-target

## 0.1.1 — 2026-05-08

### Fixed

- sticky note styling and switch publish to OIDC

## 0.1.0 — 2026-05-08

### Added

- initial scaffold (Board, StickyNote, Drawing, Connector, Shape, Cursor)
