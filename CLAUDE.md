# Agent Contract

<!--
agent_contract_version: 3
default_profile: fast
docs_token_budget: 8000
default_max_docs: 6
archive_default: false
-->

## Purpose

Operational contract for AI coding agents in this repository. Read this file at the start of every session. It is the authoritative source of truth for agent behaviour.

## Instruction Precedence

1. Explicit user task in the current chat
2. This agent contract (`AGENTS.md` / `CLAUDE.md`)
3. Tracked repository sources (`README.md`, code, tests)
4. Local/private docs only if explicitly provided by the user in-session

If conflict is unresolvable, stop and ask.

Design and UI decisions must consult the repository design system in `design-system/` when relevant. Treat it as the canonical source for product UI patterns, visual language, component examples, and design rationale before falling back to ad hoc CSS or inferred patterns.

## Execution Gate

**Default mode: plan before acting.**

On every new request, return:
1. Understanding of the request
2. Proposed plan (short)
3. `Proceed?`

Always provide a plan before executing. Do not edit files, run build/test commands, or execute write operations until explicitly approved by the user.

**Valid approval signals:** `yes` · `ye` · `ok` · `proceed` · `go ahead` · `lets go` · `let's go` · `do that` · `implement` · `apply option X`

**No fast-lane override:** even requests phrased as quick fixes or direct implementation requests still require the plan-and-approval gate before execution.

**Discussion-only mode** (do not implement until explicit approval):
- `confirm understanding` · `wdyt` · `let's discuss` · `plan first`

**Rollback recommendation gate:**
- If solving effort grows beyond expected user benefit, or surprising regressions appear, recommend rollback to the last stable branch/commit (prior breakpoint) before continuing.

## Git Workflow

`main` is the only permanent branch, live on Cloudflare Workers static
assets (platoscave.bedrockrebel.app), and stays directly committable for
routine, low-risk work — most fixes, content, and small features land there
straight away. Short-lived feature branches (named feature/ plus a short
slug, e.g. feature/rewrite-search) are spun up **on demand, not for every
change** — only when a specific piece of work warrants isolation (larger,
multi-commit, experimental, or explicitly requested). When unsure whether a
change warrants one, ask.

**Trigger phrases:**
- `commit` → test, commit, and push on whichever branch you're on (`main`
  or the current feature branch). Commit always implies push.
- `start feature <slug>` → branch off up-to-date `main` into a new feature
  branch, only when isolation is warranted.
- `merge to main` / `commit and merge to main` → from a feature branch:
  merge `--no-ff` into `main`, push, delete the branch (local + remote).
  No-op/meaningless if already on `main`.

**Scripts:**
- `scripts/start-feature.sh` (takes a slug argument) — creates a feature
  branch off up-to-date `main`.
- `scripts/ship.sh` (takes an optional commit-message argument) — adapts to
  the current branch: on `main`, commits and pushes; on a feature branch,
  commits, pushes, merges into `main`, and deletes the branch. A message is
  only required when there are staged changes to commit — it never falls
  back to a generic message.

**Rules:**
- Never commit directly to a branch other than `main` or the feature
  branch you're currently working on.
- Delete a feature branch (local + remote) immediately once merged — don't
  keep it around "just in case."
- Run `node tests/run-all.js` before every commit.
- Notes/articles publishing (`scripts/publish-note.sh`,
  `scripts/publish-notes-now.sh`) is a separate, lighter direct-to-`main`
  flow — content, not code, and unaffected by the feature-branch model.

## Context Loading

### Foundation pack (always load)

1. `README.md`

### Conditional (load when relevant)

| Task involves | Load |
|---------------|------|
| GC simulation, scoring, diagnosis, viz | `modules/garbage-can/runtime/gc-simulation.js`, `modules/garbage-can/runtime/gc-viz.js`, `modules/garbage-can/assess/assess.js`, `modules/garbage-can/explorer/explorer.js` |
| Emergence module | `modules/emergence/emergence-primer.js`, `modules/emergence/emergence-primer-gantt.js`, `modules/emergence/index.html`, `modules/emergence/ganttgol/index.html` |
| Module 06 Ambiguous Documents | `modules/ambiguity-clarity/index.html`, `modules/ambiguity-clarity/section-map/index.html`, `modules/ambiguity-clarity/section-map/section-map.js`, `css/pages/the-descent.css` |
| UI, CSS, navigation, IA | `design-system/index.html`, `design-system/BACKLOG.md`, `docs/10-guides/GUIDE-architecture.md` |
| Module 04 Learning & Feedback | All files in `modules/learning-feedback/*` + relevant contract tests in `tests/` |
| Products Over Projects module | `modules/products-over-projects/index.html`, `modules/products-over-projects/taxonomy/index.html`, `modules/products-over-projects/assessment/index.html`, `modules/products-over-projects/assessment/products-over-projects-assessment.js`, `css/pages/products-over-projects.css`, `tests/test-products-over-projects-assessment.js` |
| Flow & Queuing module | `modules/flow-queuing/index.html`, `modules/flow-queuing/taxonomy/index.html`, `modules/flow-queuing/explore/index.html`, `modules/flow-queuing/concept-graph/index.html`, `modules/flow-queuing/derivation/index.html`, `modules/flow-queuing/flow-queuing-model.js`, `modules/flow-queuing/flow-queuing.js`, `modules/flow-queuing/concept-graph/concept-graph.js`, `css/pages/flow-queuing.css`, `tests/test-flow-queuing-explore-contract.js` |
| Force graph (Skills, Concept Map) | `modules/experience-skill-graph/index.html`, `modules/experience-skill-graph/cv/index.html`, `modules/flow-queuing/concept-graph/concept-graph.js`, `js/force-graph-utils.js`, `css/components/force-graph-states.css`, `css/components/force-graph-chrome.css` |
| Boundary-free monitoring module | `modules/satellite-index/index.html`, `modules/satellite-index/demo/index.html`, `modules/satellite-index/demo/satellite-index.js`, `modules/satellite-index/three/index.html`, `modules/satellite-index/three/satellite-index-three.js`, `css/pages/satellite-index.css`, `tests/test-satellite-index-contract.js` |
| Identity and Difference module | `modules/identity-and-difference/index.html`, `modules/identity-and-difference/setup/index.html`, `modules/identity-and-difference/derivation/index.html`, `modules/identity-and-difference/limits/index.html`, `modules/identity-and-difference/overlap-model.js`, `modules/identity-and-difference/overlap-figures.js`, `css/pages/identity-difference-module.css`, `tests/test-identity-difference-module-contract.js` |
| Semantics and labels | Treat implementation and tests as canonical; align across UI, summaries, legends |

Profiles:
- `fast`: foundation pack + one relevant conditional row/set max
- `deep`: foundation pack + all relevant conditional docs up to 8k token budget

### Repository map hygiene

`REPO_MAP.md` is an auto-generated structural index of JavaScript symbols, HTML pages, and script loading relationships. Use it to orient before broad repo exploration or cross-module work, but treat tracked source, tests, and `README.md` as canonical.

For new JavaScript files, or files whose primary responsibility changes significantly, add or update a brief top-of-file purpose comment. Keep it factual and one sentence long so the repository map can describe the file accurately when regenerated. Prefer ownership-specific comments such as "renders Sentinel-derived spectral surfaces with satellite basemap and optional MapTiler contours-v2 isolines" over vague comments such as "handles the Explorer". Do not add long prose, noisy boilerplate, or internal implementation notes only for the map; the map reads the leading file comment and top-level symbols.

For new HTML pages, or pages whose purpose/title changes significantly, keep the `<title>`, primary `<h1>`, and `<meta name="description">` aligned with the page's actual role. `REPO_MAP.md` uses title/H1/script references for HTML orientation; metadata should remain factual and specific for source readers, generated pages, search, and sharing.

## Hard Gates (pre-commit)

**Always run before committing:** `node tests/run-all.js`

Includes navigation link checks and notes build checks.

**Optional** (auto-skips without Playwright): `node tests/test-browser-smoke-optional.js`

**Semantics/copy changes:** keep GC and Flow & Queuing terms aligned with implementation and tests as canonical; update relevant docs in the same change.

**Merge readiness:** tests pass, no docs integrity errors, no known mismatch between code behavior and documented semantics.

## Change Trigger Matrix

| Changed | Also update |
|---------|-------------|
| GC model math or outputs | Tests + user-facing summary logic/copy |
| Flow & Queuing model math, symbols, or labels | Tests + any affected user-facing docs |
| UI labels/readouts | All affected surfaces (legend, runtime text, summary) |
| Module title, section name, or IA label | `modules/index.html`, `js/nav-controller.js`, module page labels, redirect copy |
| New JS/HTML file or major responsibility change | JS top-of-file purpose comment for `REPO_MAP.md`; HTML title/H1 and meta description kept aligned |
| Contributor or release workflow | `README.md` + tracked workflow docs |
| `AGENTS.md` or `CLAUDE.md` | Both files must remain byte-for-byte identical (enforced by `scripts/check-claude-links.js`) |
| Vendored library version bumped (D3, KaTeX) | `colophon/index.html` |
| Boundary-free monitoring framing changed | `modules/index.html`, `js/module-route-data.js`, `modules/satellite-index/index.html` — keep IA and back-links consistent; sub-nav is 01 Overview · 02 Explorer, demo/ URL preserved but unlinked |
| Articles content or IA changed | `articles/index.html` — keep consistent with notes/ IA pattern |
| Runtime API, IA, workflow, or file responsibility changed | Update the affected collaborator docs in the same change; do not perform broad doc sweeps for unrelated edits |

## Module IA Contract

- Live module root is canonical local section `01` at /modules/<slug>/
- Root module page must have:
  - `class="module-back-link"` pointing to `../`
  - `class="module-sub-nav"`
  - Exactly one active link: class module-sub-nav-link--active, href="./", aria-current="page", section number `01`
- Never use root hard redirect (meta refresh) for live module roots
- Legacy nested paths may redirect **to** root, never the reverse
- New module scaffold: `node scripts/new-module.js` with --slug and --title flags

Tests enforcing this contract:
- `tests/test-module-landing-pattern-contract.js`
- `tests/test-nav-modules-menu-contract.js`
- `tests/test-navigation-links.js`

## Critical Paths

| System | Files |
|--------|-------|
| Theme bootstrap | `theme.config.js`, `js/theme-bootstrap.js` |
| Styles | `css/tokens.css`, `css/themes.css` + layered css files |
| GC logic | `modules/garbage-can/runtime/gc-simulation-core.js`, `modules/garbage-can/runtime/gc-simulation.js`, `modules/garbage-can/runtime/gc-scoring.js`, `modules/garbage-can/runtime/gc-diagnosis.js`, `modules/garbage-can/runtime/gc-viz.js` |
| GC narrative | `modules/garbage-can/runtime/gc-pressure-narrative.js` — must load before assess.js / explorer.js |
| GC page wiring | `modules/garbage-can/assess/assess.js`, `modules/garbage-can/explorer/explorer.js` |
| Module 06 runtime | `modules/ambiguity-clarity/index.html`, `modules/ambiguity-clarity/section-map/index.html`, `modules/ambiguity-clarity/section-map/section-map.js`, `css/pages/the-descent.css` |
| Module 04 runtime | `modules/learning-feedback/mix-mapper-data.js`, `modules/learning-feedback/mix-mapper-semantics.js`, `modules/learning-feedback/mix-mapper-geometry.js`, `modules/learning-feedback/mix-mapper-layout-utils.js`, `modules/learning-feedback/mix-mapper-node-utils.js`, `modules/learning-feedback/mix-mapper-mode-policy.js`, `modules/learning-feedback/mix-mapper-tooltip.js`, `modules/learning-feedback/mix-mapper-interactions.js`, `modules/learning-feedback/mix-mapper-renderer.js`, `modules/learning-feedback/mix-mapper.js` |
| Products Over Projects runtime | `modules/products-over-projects/index.html`, `modules/products-over-projects/taxonomy/index.html`, `modules/products-over-projects/assessment/index.html`, `modules/products-over-projects/assessment/products-over-projects-assessment.js`, `css/pages/products-over-projects.css` |
| Flow & Queuing runtime | `modules/flow-queuing/index.html`, `modules/flow-queuing/taxonomy/index.html`, `modules/flow-queuing/explore/index.html`, `modules/flow-queuing/derivation/index.html`, `modules/flow-queuing/flow-queuing-model.js`, `modules/flow-queuing/flow-queuing.js`, `modules/flow-queuing/concept-graph/concept-graph.js` |
| Flow & Queuing math rendering | `assets/vendor/katex/katex.min.css`, `assets/vendor/katex/katex.min.js`, `js/katex-render.js` |
| Emergence runtime | `modules/emergence/emergence-primer.js`, `modules/emergence/emergence-primer-gantt.js` |
| Force-graph shared layer | `js/force-graph-utils.js`, `css/components/force-graph-states.css`, `css/components/force-graph-chrome.css` |
| Boundary-free monitoring module | `modules/satellite-index/index.html`, `modules/satellite-index/demo/index.html`, `modules/satellite-index/demo/satellite-index.js`, `modules/satellite-index/three/index.html`, `modules/satellite-index/three/satellite-index-three.js`, `css/pages/satellite-index.css` |
| Identity and Difference runtime | `modules/identity-and-difference/index.html`, `modules/identity-and-difference/setup/index.html`, `modules/identity-and-difference/derivation/index.html`, `modules/identity-and-difference/limits/index.html`, `modules/identity-and-difference/overlap-model.js`, `modules/identity-and-difference/overlap-figures.js`, `css/pages/identity-difference-module.css` |
| Tests | `tests/run-all.js` |

**Non-negotiable constraints:**

- Assess path fixes problemInflow to 'moderate' — survey does not capture inflow timing. Explorer exposes all four parameters. See `docs/10-guides/GUIDE-architecture.md`.
- Page wiring calls window.buildGcPressureNarrative and window.getDiagnosisPreview as globals — both set by gc-pressure-narrative.js and gc-diagnosis.js before page wiring runs.
- Use simResult.meta.problems (not a hardcoded constant) when computing problem proportions.
- Emergence module (Module 01) root is canonical local section `01` at `modules/emergence/`. Section `02` (GANTT meets Game of Life) is at `modules/emergence/ganttgol/`. Legacy paths under `modules/emergence-primer/` redirect to these and must never be the canonical destination.
- Experience/Skills Graph has two sections: section `01` (Skills Graph) at `modules/experience-skill-graph/` and a CV subpage at `modules/experience-skill-graph/cv/`. Both must carry a module-back-link pointing up to the modules catalogue.
- Module 06 root is canonical local section `01` at `modules/ambiguity-clarity/`; Document Map is local section `02` at `modules/ambiguity-clarity/section-map/`.
- Document Map anchor switch behavior is part of the feature contract: anchor-type buttons set the active mode and must stay keyboard-accessible with synchronized `aria-pressed` state.
- Module 04 root is canonical local section `01` at `modules/learning-feedback/`, titled "Epistemic Bets" under "Learning & Feedback".
- Products Over Projects root is canonical local section `01` at `modules/products-over-projects/`. Sections: `01` Risk Lens, `02` Taxonomy (`modules/products-over-projects/taxonomy/`), `03` Assessment (`modules/products-over-projects/assessment/`).
- Products Over Projects is written in an academic, risk-management tone. Avoid Substack/Medium-style hooks and ideology framing. The core claim is product-mode versus project-mode as a dominant residual-risk distinction, not "products good, projects bad."
- Products Over Projects assessment classifies residual risk families: product uncertainty, execution uncertainty, and hazard/control exposure. Keep classifier behavior covered by `tests/test-products-over-projects-assessment.js`.
- Products Over Projects assessment result scorecard denominators must be derived from each family's slider count multiplied by 3 (the scale maximum). Never replace with hardcoded fraction suffixes such as "15" for product or "9" for control.
- Products Over Projects should refer to familiar risk-management frameworks where relevant, including ISO 31000, IEC 31010, COSO ERM, PMI risk management, FMEA/FMECA, bowtie analysis, NIST RMF, ISO/IEC 27005, HACCP, ISO 14971, and ICH Q9(R1).
- Mix Mapper SVG colors: never use color-mix(…, transparent) via D3 .attr() — broken on iOS WebKit. Use D3 .style() for all visual properties (fill, stroke, fill-opacity, stroke-opacity) on SVG elements.
- Mix Mapper SVG text: dominant-baseline and text-anchor must be CSS properties on the label class in `css/pages/mix-mapper.css`, not SVG presentation attributes.
- Mix Mapper complexity feedback/learning pulses travel backward on their arc, dwell at the absorbing node, then re-enter the next downstream primary flow segment. Do not add node pulse/glow unless explicitly requested.
- Mix Mapper legend order is Learning, Process, Assumptions. Active Learning emphasizes moving dots only; active Assumptions owns active blue/slate arc emphasis.
- buildColors() reads --viz-* token tier (--viz-ink-faint, --viz-ink-ghost, --viz-sage, --viz-rust, etc.). Do not revert to --ink-* UI tokens.
- Flow & Queuing module root is canonical local section `01` at `modules/flow-queuing/`. Sections: `01` Flow and Waiting, `02` Taxonomy (`modules/flow-queuing/taxonomy/`), `03` Explore (`modules/flow-queuing/explore/`), `04` Concept Map (`modules/flow-queuing/concept-graph/`), `05` M/M/1 Derivation (`modules/flow-queuing/derivation/`).
- Flow & Queuing Explore preset behavior: there is no standalone reshuffle button. Re-clicking the currently active preset reseeds local variability while preserving preset averages.
- Flow & Queuing Explore chart token contract: bar fills use the `--ink-ghost` UI neutral tier; the capacity reference line uses `--rust` accent. Do not use `--viz-*` data-viz tokens for Explore bar fills.
- Flow & Queuing Explore must include a `[data-queue-fallback]` element that is visible by default and hidden by JS on successful D3 init. Do not remove this element.
- Flow & Queuing symbol labels use non-division notation for readability: `WIP (L)`, `Lead time (W)`, `Arrival rate (λ)`, `Service capacity (μ)`, `Utilization (ρ)`, `Cₐ`, `Cₛ`.
- Flow & Queuing Concept Map semantics: dashed links (`kind: contradicts`) represent explicit contradiction edges from assumptions.
- Flow & Queuing section 01 (Flow and Waiting) loads KaTeX for math rendering: `assets/vendor/katex/katex.min.css` in the head, then `assets/vendor/katex/katex.min.js` + `js/katex-render.js` at end of body. No CDN fallback by design. Equations use `data-formula` attribute on figure elements with class `queue-machine-equation`.
- Flow & Queuing section 05 (M/M/1 Derivation) must use scientific-article equation treatment: equations are in-flow display math with `data-formula` and right-aligned equation numbers; do not use equation `figcaption` content, hidden or visible, as the source of explanatory prose. Put definitions and explanatory text in visible essay-body prose.
- Identity and Difference module root is canonical local section `01` at `modules/identity-and-difference/`. Sections: `01` Overview, `02` Setup (`modules/identity-and-difference/setup/`), `03` Derivation (`modules/identity-and-difference/derivation/`), `04` Limits (`modules/identity-and-difference/limits/`). It is the formal companion to `articles/identity-and-difference/`, which links to it.
- Identity and Difference equation numbers run continuously across the module: Setup (1)–(7), Derivation (8)–(23), Limits (24) onward. Cross-page references link to the target section's `#eq-N` anchor. Pages 02–04 load KaTeX and reuse the shared `queue-machine-equation` / `eq-number` / `eq-ref` equation classes; follow the Flow & Queuing section 05 equation treatment.
- Identity and Difference figures take every number from `modules/identity-and-difference/overlap-model.js`. The no-JS SVG paths and readouts in section `01` are generated from that model for its default state (normal shape, separation 2.2, boundary 1.1); `tests/test-identity-difference-module-contract.js` fails if they drift. Numbers quoted in prose must be true bounds, not rounded past the value (write "exceeds 0.94", not "at least 0.95" for 0.9458).
- M/M/1 derivation assumptions must stay explicit: homogeneous Poisson arrivals, independent exponential service times, one work-conserving server, infinite waiting room/no lost arrivals, independent arrival and service processes, and stability `λ < μ`.
- M/M/1 memoryless-property graphics must show the conditional residual time correctly: after conditioning on survival past `s₀`, the residual variable is shifted back to zero and has the same exponential density. Do not represent the result only as an unnormalised tail of the original density.
- Force-directed graphs (Skills graph, Concept Map) share interaction-state classes (`is-dim`, `is-related`, `is-group-focus`, `is-active`) defined in `css/components/force-graph-states.css`, and shared focus/legend-filter helpers in `js/force-graph-utils.js`. New force graphs must use these classes and helpers; page-local visual overrides are allowed when these shared classes remain the source of interaction state.
- Force graphs use the light/pastel palette tier (`--rust-light`, `--gold`, `--sage-light`) for node fills. Do not use saturated `--viz-*` data-viz tokens for force-graph nodes.
- Force graph viz chrome (legend, helper, detail panel, node labels) uses mono uppercase microtype: var(--mono) at ~0.6rem with letter-spacing 0.05 to 0.06em and text-transform uppercase.
- Boundary-free monitoring is a live catalogue module at `modules/satellite-index/`, marked with the small Demo tag in `modules/index.html`. Legacy `cases/` URLs redirect to the promoted module paths.
- Boundary-free monitoring module IA: 01 Overview (`modules/satellite-index/index.html`), 02 Explorer (`modules/satellite-index/three/`). The Plotly demo (`modules/satellite-index/demo/`) is archived — URL preserved, all JS and HTML intact, but removed from sub-nav and cross-links on the overview and Explorer pages. The context link and H1 on the overview and Explorer read "Boundary-free monitoring". Do not add a Demo section back to sub-nav.
- Satellite Index live pipeline is connected: the WORKER_URL constants in `modules/satellite-index/demo/satellite-index.js` and `modules/satellite-index/three/satellite-index-three.js` point to the deployed Cloudflare Worker at https://satellite-worker.platoscave.workers.dev (not a secret, safe to commit). The Worker is a separate project outside this repo (satellite-worker). `runAnalysis()` fetches the combined analysis endpoint; `generateNdviGrid()` is the fallback on Worker, imagery, or decode failure. All Worker requests must include `X-API-Key: WORKER_API_KEY`.
- `MAPTILER_API_KEY` in `modules/satellite-index/demo/satellite-index.js` and `modules/satellite-index/three/satellite-index-three.js` is a client-side tile access key, domain-restricted to platoscave.bedrockrebel.app and localhost. It is not a backend secret and is safe to commit. Do not treat it as a sensitive credential.
- `WORKER_API_KEY` in `modules/satellite-index/demo/satellite-index.js` and `modules/satellite-index/three/satellite-index-three.js` is a build-time placeholder `'__WORKER_API_KEY__'` in source. The Cloudflare Workers build (`scripts/cf-build.sh`) substitutes it with the real value from the `WORKER_API_KEY` build variable (Settings → Build → Build variables and secrets — build-time only, not accessible at runtime) at build time. Never replace the placeholder with a real value in source. To rotate: update the `WORKER_API_KEY` build variable and redeploy; also run `wrangler secret put API_KEY --env production` in the satellite-worker repo.
- MapLibre GL JS and Plotly.js load from exact-pinned jsdelivr CDN URLs in the Satellite Index demo. No vendored copies. This is an intentional PoC decision — do not vendor these unless the project graduates beyond PoC.
- Satellite Index demo must guard missing MapLibre/Plotly globals and show unavailable states instead of throwing. `runAnalysis()` must reset busy/button state through a final UI-reset path after data or render failures.
- Satellite Index live Worker calls are viewport-area guarded: `MAX_LIVE_VIEWPORT_AREA_KM2` is 2 km² / 200 hectares. Above that, the primary action must switch to zoom-in state and the POST /analysis endpoint must not be called.
- Satellite Index viewport readout is live: `updateViewportReadout()` shows area and selected grid size while the map moves, and switches to a zoom-in warning above 200 hectares.
- Satellite Index grid sizing is adaptive: `SMALL_VIEWPORT_GRID_SIZE` 512 at or below 10 hectares, `MEDIUM_VIEWPORT_GRID_SIZE` 256 from 10 to 200 hectares. This is a request/render sampling policy, not a claim of source resolution beyond Sentinel's native data.
- Satellite Index Plotly NDVI smoothing is render-only: keep `lastNdviGrid` as the decoded/source grid, cache the smoothed display copy in `lastRenderNdviGrid`, and use `NDVI_RENDER_SMOOTHING_PASSES` for the conservative 3×3 weighted smoothing pass.
- Satellite Index NDVI transport uses the full theoretical NDVI domain: Worker grayscale PNG encoding must map NDVI -1 to byte 0 and NDVI +1 to byte 255, and `decodeNdviPng()` decodes with `NDVI_ENCODE_MIN = -1` and `NDVI_ENCODE_MAX = 1`. Do not reintroduce the old clipped -0.2 to 0.85 transport range.
- Satellite Index overview copy must state that a procedural fixture preserves the interaction model when the live path is unavailable; the Explorer (three/) copy must state that the fixture is not real crop data. Do not reintroduce fixture-only or "not yet connected" wording while `WORKER_URL` remains active.
- Satellite Index NDVI colorscale uses a brightened platoscave palette: copper (`#B84F35`) → ochre (`#C98B2E`) → gold (`#E1BA45`) → fresh sage (`#88B96B`) → green (`#4F8F45`). Do not replace with a generic green colorscale.
- Satellite Index Plotly scene may include two surface traces: (1) an optional flat luminance base at `NDVI_BASE_PLANE_Z` from the Worker's RGB PNG, percentile-stretched (2nd–98th percentile), opacity 0.7, warm neutral colorscale; (2) the NDVI surface above it. When cached base data exists, keep trace order base first, NDVI second, and toggle the base via Plotly `visible` rather than removing/reinserting the trace. The Satellite base toggle is a button with `aria-pressed`; it re-renders cached data only and must not refetch Worker data. Do not revert it to a hidden checkbox pattern.
- Satellite Index Plotly scene uses local metric axes from `buildLocalAxes()`: x is easting meters from the west edge, y is northing meters from the south edge, with axis titles `E` and `N`. Do not reintroduce the 3D north arrow unless explicitly requested.
- Satellite Index demo chrome stays intentionally quiet: no `Index NDVI` control label, no map/surface panel labels, and no normal "Surface rendered" status copy above the canvases. Date/cloud coverage for live scenes belongs in the Plotly annotation. Status text is for loading, errors, and viewport-limit warnings only.
- Satellite Index controls hierarchy: `Load indices` is the single primary action in the Explorer. The archived Plotly demo may retain `Analyse viewport →`; its base-map toggle belongs to the Plotly surface chrome as a quiet `Base map` view setting with a compact switch; do not style it as a peer action button. The Explorer may expose quiet post-analysis context switches for same-scene Sentinel RGB and Terrain, but they must stay subordinate to `Load indices`.
- Satellite Index index isolines are explicit top-plane `scatter3d` traces from `buildIndexContourTraces()`, not Plotly surface contours. Keep surface `contours` disabled so isolines do not appear on every height level. Isolines use dark green `#123D1E`, interval 0.2 index units, and `INDEX_CONTOUR_TOP_OFFSET`.
- Sentinel Hub PNG orientation: row 0 = northernmost latitude. Both `decodeNdviPng` and `decodeRgbToLuminance` call grid.reverse() before returning so row 0 = southernmost, matching Plotly's y=0=south convention and `generateNdviGrid`'s own ordering.
- Satellite Index demo layout: map and NDVI surface side-by-side at ≥900px (1fr 1fr grid); both panels use aspect-ratio 1 (square). On mobile they stack full-width.
- Explorer HUD structure: the satellite-three-hud overlay is positioned top-left inside the satellite-three-viewer and stays compact. The desktop HUD uses one quiet toolbar capsule ordered as viewport action, single Terrain switch, and request-area readout; transient status sits adjacent to the capsule. Scene metadata lives below the viewer and is hidden until analysis has run. The HUD is promoted to its own GPU compositing layer with transform translateZ(0) and will-change transform to prevent WebGL canvas compositing blur on the overlaid text. Do not move controls outside the viewer or change the GPU promotion.
- Explorer HUD mobile layout (≤700px): the HUD collapses to a single compact nowrap row pinned to the bottom of the viewer. The viewport readout (class satellite-meta) is hidden on mobile; the status text goes inline in the same row. The HUD gets a semi-transparent var(--paper) background (85% opaque) so it reads over the terrain canvas without covering it. Do not restore flex-wrap or the full-width status row on mobile.
- Explorer sticky stage: CSS position:sticky is unreliable on the stage element because overflow-x:hidden on html/body (in `css/base.css`) blocks the sticky scroll container in some Chromium builds. Use a JavaScript IntersectionObserver on a 1px sentinel element inserted before the stage: when the sentinel scrolls above the viewport, add class satellite-three-stage--stuck (which applies position:fixed at ≥701px with full-width and var(--paper) background) and insert a spacer that fills the vacated height. Call map resize and renderer resize on both stuck and unstuck transitions. The sticky stage is desktop-only (skip observer if viewport is ≤700px at init).
- Explorer base context controls are quiet switches inside the HUD toolbar. Default/off means Basemap context using the cached MapTiler satellite texture. `Scene RGB` is available only after a live Worker response includes Sentinel RGB imagery, and means same-acquisition Sentinel context at lower resolution than MapTiler. `Terrain` means MapTiler `contours-v2` vector tiles rendered through MapLibre into a paperlike contour texture and a Terrain-only explanatory note below the viewer. `Scene RGB` and `Terrain` must be mutually exclusive, do not reintroduce a visible Basemap peer button, and do not render shaded Terrain RGB imagery as the terrain view.
- Explorer contour map uses `pixelRatio: 1` on the hidden MapLibre map instance. Without this, high-DPR devices (mobile 2–3×) render a 4096–6144px canvas and compress it into the 2048px texture, halving or thirding effective line widths. Do not remove the pixelRatio option.
- Explorer contour texture density is viewport-adaptive: default Terrain context snapshots at 2048px, but field-scale viewports at or below 10 hectares snapshot at 3072px so existing MapTiler contour features have more raster room before being mapped onto the Three.js base plane. Do not fake extra contours or change MapTiler feature semantics to imply elevation detail not present in the source tiles.
- Explorer contour line style: dark teal hierarchy, all lines fully opaque, four nth_line tiers with colors #071F17 (10), #0D3028 (5), #1A4A3E (2), #2D6458 (default/1). Line widths interpolate across zoom stops 9/14/16/19; at z19 (overzoom reached for small viewports) widths are 60/44/28/16px for nth_line 10/5/2/1. Do not reduce these to sub-pixel values at the high-zoom stop or restore per-tier opacity stepping — the contrast is intentional for the snapshotted texture.
- Explorer HUD colour scheme: the HUD uses quiet neutral/translucent instrument-panel surfaces with dark ink tokens so controls and metadata read on both the map and the rendered canvas. The Terrain switch uses neutral active states, the hectare readout is read-only and neutral by default, and the loading spinner stays small, transparent, and ink-toned (smaller on mobile). Reserve attention colour for blocked/warning states such as viewport area limits; do not use translucent white-on-dark styling or yellow active control surfaces in the live Explorer HUD.
- Explorer overlay colour scheme: the rendered-canvas north arrow and colorscale legend use ink tokens with no text shadow, glow, or white overlay text. Keep them transparent and unboxed.
- Explorer overlay positions: north arrow stays at the top-right; colorscale legend stays below it at the same right edge to clear the arrow. Do not return either to the left edge.
- Explorer primary button label: "Load indices" before analysis, "New viewport" after a surface is rendered. Do not revert to "Clear / reset".
- Explorer map has no MapLibre `NavigationControl`. Do not add one.
- Explorer fallback copy: `fallbackReason` uses the user-facing string `'live imagery unavailable'`. Never use technical strings like `'Worker key not injected'` in user-facing copy.

## Task Templates

### Feature change
1. Load foundation pack + relevant conditional docs
2. Implement
3. Add/update tests
4. Run `node tests/run-all.js`
5. Update `README.md` if behaviour or IA changed

### Bug fix
1. Reproduce
2. Patch minimal scope
3. Add regression test where feasible
4. Run `node tests/run-all.js`
5. Document if user-facing semantics changed

### Docs-only change
1. Edit tracked docs only
2. Keep aligned with code as source of truth
3. Validate links/references if conventions changed

## Handoff Trigger

Stop feature work and produce a `HANDOFF.md` update when any of these fire:

- The system warns that context is approaching the limit or autocompaction is imminent.
- The user reports context usage at or above 80% (checked via the /context slash command).
- The user explicitly asks for a handoff.

Handoff structure (keep consistent with prior `HANDOFF.md` if present; otherwise create it with this structure):

1. Session summary — what this session was about
2. Repository + branch state
3. Commits from this session
4. Files changed (grouped by commit or WIP)
5. Validation run result (`node tests/run-all.js`)
6. Open decisions / WIP
7. Suggested next actions
8. Session start checklist

## Final Response Contract

Report on completion:
1. What changed (files + intent)
2. Tests run and result
3. Residual risks or follow-ups
