# Decision log — Weather Dashboard (Task 1)

## 2026-12-14 — Environment check & getting oriented

- **Did:** Verified the starter on branch `functional-components_yuyuu-8`: Node 24, `pnpm install`,
  `verify:harness`, `lint`, `format`, `test`, `coverage`, `build` all green; Husky hooks wired. `pnpm` was
  missing from PATH (Husky hooks would fail on commit) — the student enabled it with `corepack enable pnpm`
  and confirmed `pnpm dev` serves the placeholder page.
- **Options considered:** No design choice in this step (tooling only). Raised one open question: coverage
  config has no `coverage.include`, so untested files may not count toward the percentage — pointed to the
  Vitest `coverage.include` docs.
- **Decision & justification:** Unresolved (not student's call yet) — coverage `include` question asked but
  not answered this session; revisit before writing tests.
- **Concepts explained:** What "state" is and how to tell it apart from props, derived values and constants;
  where state should live (closest common parent). Reading: react.dev "Thinking in React" (steps 3–4),
  `docs/hooks.md` → _Basic Hooks_. Also walked through how the task is submitted (PR into
  `functional-components`, deploy link in the PR description, CI, `CHANGELOG.md`, mentor session).
- **TODO:** Sketch the component tree and state plan; decide on coverage `include`; open a draft PR so its
  link can be submitted early.

## 2026-12-15 — Component & state plan (first sketch)

- **Did:** Planning only, no code. PR #1 opened into `functional-components` so its link could be submitted
  early. The student's sketch: search input, units switcher (its own component), search result block,
  saved-locations list, error test button. Search input text is state; a loader driven by an `isLoading`
  flag during search; the search result is needed by two components (result block and "save" action), so
  it lives above the result component; saved locations persist in `localStorage`; in a `SavedLocation`,
  `weather`, `status` and `error` change after it is saved.
- **Options considered:** City-name suggestions while typing vs search on submit only. Criteria: what
  Feature 3 requires on submit, and the extra effect complexity suggestions bring (Feature 6: stale
  responses, duplicate requests).
- **Decision & justification:** No suggestions — "это моя идея и не нужны по заданию".
- **Concepts explained:** Lifting state up to the closest common parent of the components that need it;
  state vs props vs derived values applied to this app.
- **TODO:** How the units switcher behaves after a search has already run; what state describes a failed
  search; where the Error Boundary sits; `useState` vs `useReducer` for saved locations; coverage `include`.

## 2026-12-15 — Saved-locations state tool: `useReducer`

- **Did:** Decision only, no code yet. Also settled two plan details: units apply to the search request and
  are stored with the saved location (not a display toggle); the search is described by a single status
  (no result yet → pending → found / error, with the error text in an `error` field) instead of separate
  `isLoading` / `error` / `result` values, and the error block replaces the results area.
- **Options considered:** `useState` vs `useReducer` for the saved-locations collection with per-item
  `idle → loading → success/error`. Criteria: keeping add / remove / refetch consistent, expressing the
  per-item lifecycle, unit-testing the update logic in isolation. Reading: `docs/hooks.md` → _Basic Hooks_
  (`useState`), _Advanced Hooks_ (`useReducer`); react.dev "Extracting State Logic into a Reducer".
- **Decision & justification:** `useReducer` — "каждая локация проходит idle → loading → success/error;
  для теста можно просто прокидывать мок данные, рендер не обязателен".
- **Concepts explained:** A reducer is a pure `(state, action) => newState` function, so it can be tested
  by calling it directly. Fetch/request errors are ordinary state rendered conditionally; an Error Boundary
  only catches errors thrown during rendering, not in effects, promises or event handlers.
- **TODO:** List the reducer's actions and what each changes; Error Boundary placement and fallback;
  search-status state tool; coverage `include`.

## 2026-12-15 — Saved-locations reducer: actions design

- **Did:** Designed the reducer's actions on paper, no code yet:

  | Action    | Dispatched by              | Payload                                         | Change                                                     |
  | --------- | -------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
  | `add`     | "Save" click               | all `SavedLocation` fields but `status`/`error` | new location added with `status: 'success'`                |
  | `delete`  | "Delete" click             | `{ id: string }`                                | location with that id removed                              |
  | `refresh` | "Refresh" click on an item | `{ id }`                                        | that location's `status` → `'loading'`                     |
  | `success` | effect, response arrived   | `{ id, weather }`                               | `status` → `'success'`, new `weather`, old `error` cleared |
  | `error`   | effect, request failed     | `{ id, error }`                                 | `status` → `'error'`, `error` text set                     |

- **Options considered:** Adding a location with its search weather vs adding it without weather and
  fetching again; whether the search belongs in this reducer or in its own state. Criteria: what data
  exists at the moment of each action, keeping the reducer pure (no fetch, no `localStorage`, no id
  generation inside it).
- **Decision & justification:** Add with the weather already fetched by the search, always as `success`,
  and the "Save" button is unavailable after a failed search — no second request is needed. Search lives
  in its own state, not in this reducer. `refresh` carries only the id, because no weather exists yet when
  the user clicks; a successful response clears the old error.
- **Concepts explained:** `dispatch` as the only way to change reducer state; immutable updates (React
  compares by reference, so mutating `city.weather` would not re-render); the effect, not the reducer,
  starts the request when it sees `status: 'loading'`; action names describe what happened.
- **TODO:** On `error`, keep or drop the last known `weather`; when a saved location can be `idle` (e.g.
  after reload); Error Boundary placement and fallback; coverage `include`.

## 2026-12-15 — Project structure & first types

- **Did:** Copied `Units`, `Status` and `SavedLocation` from `docs/TASK.md` into separate model files.
  Review found a missing type import, empty component files (Oxlint `no-empty-file`), missing final
  newlines and inline comments copied from the spec — the student is fixing them.
- **Options considered:** Grouping by file kind (`shared/` types + `components/`), by feature (everything
  for one part in one folder), or mixed. Criteria: where you or a mentor would look for a file later, how
  many folders deleting one feature touches, which parts of the app import a given type, and where
  non-component code (reducer, hooks) goes. Tests next to the code vs a separate `tests/` folder.
- **Decision & justification:** Mixed — "всё общее вынести в shared, а то, что касается только чего-то
  одного, держать рядом в components"; the reducer goes in `shared`, hooks in their own folder there;
  unit tests sit next to the code they test.
- **Concepts explained:** Each TS file is a module with its own scope: `export` allows a name to be used
  elsewhere, `import` brings it in; `import type` imports types only and leaves nothing in the JS output;
  import paths are relative to the importing file.
- **TODO:** Move files and fix imports; remove the empty `src/tests/` folder; then write the reducer and its
  tests.

## 2026-12-15 — Project structure revised: group by file kind

- **Did:** Fixed the review findings (type imports, empty files, final newlines, spec comments); `tsc`,
  `lint` and `format` are clean. Moved `Units` and `Status` to shared types. Revisited the structure while
  deciding where `SavedLocation` goes.
- **Options considered:** Keep the mixed layout (`SavedLocation` is used by the reducer, the hook, the list
  and tests, so it counts as shared) or switch to grouping by file kind (types / components / hooks).
  Criteria: whether the mixed rule leaves anything truly component-local; where component tests live;
  shared code must not import from a specific component — achievable in either layout.
- **Decision & justification:** Switch to grouping by file kind — "смешанный подход путающий при поиске
  файлов". Supersedes the mixed-layout decision above.
- **Concepts explained:** Relative import paths are resolved from the importing file (`..` goes one folder
  up); moving files in the VS Code explorer offers to update imports. Dependency direction: shared code
  should not depend on a specific component.
- **TODO:** Decide where the reducer and tests live in the new layout; move `SavedLocation`; commit; then
  write the reducer and its tests.

## 2026-12-15 — Layout settled: where the reducer and tests live

- **Did:** Finished the by-kind layout: `src/components/` (`App.tsx`), `src/types/` (`SavedLocation`,
  `Status`, `Units`, with fixed same-folder imports), `src/hooks/`, `src/tests/` (`App.test.tsx`). `main.tsx`
  was briefly moved into `components/`, which broke the build (`index.html` loads `/src/main.tsx`) and the
  harness check; it was moved back to `src/`. `tsc`, `lint`, `format`, `verify:harness`, `test` and `build`
  are green.
- **Options considered:** Reducer in `hooks/` vs a separate folder for plain functions (`libs/`). Criteria:
  a reducer is a pure function, not a hook; the by-kind rule means a folder name should match its contents;
  more non-hook functions are coming (the weather API request). Tests next to code vs one `tests/` folder.
- **Decision & justification:** Reducer goes to `src/libs/` — "hooks только для хуков". All tests go in
  `src/tests/`.
- **Concepts explained:** `main.tsx` is the entry point (mounts `<App />` into `#root`), not a component;
  `vite-env.d.ts` is a type-declaration file for Vite features and stays in `src/`; a hook is a function
  starting with `use` that calls other hooks, while a reducer is a plain pure function.
- **TODO:** Commit; write the reducer (action union type, `switch`, new array per action, unknown-id case)
  and its tests.

## 2026-12-15 — Saved-locations reducer implemented

- **Did:** Wrote `src/libs/reducer.ts`: a discriminated-union `ReducerAction` (`add`, `delete`, `refresh`,
  `success`, `error`) and a reducer over `SavedLocation[]` with an explicit `SavedLocation[]` return type.
  `add` appends (spread), `delete` uses `filter`, `refresh` / `success` / `error` use `map` and replace only
  the matching item. Review rounds fixed: state typed as one location instead of a list; a module-level
  `id` counter inside the reducer (impure — ids now come in the payload); results wrapped as
  `[...state, ...state.map()]`, which duplicated items; `as Status` assertions replaced by a typed `map`
  callback; unnecessary `?.`; `success` now clears the old `error`. `tsc`, `lint`, `format` are green.
- **Options considered:** `add` payload as a full `SavedLocation` (the caller sets `status`) vs
  `SavedLocation` without `status` / `error` with the reducer setting the status. Criterion: who
  guarantees that a newly saved location is always `success`. Reading: TypeScript utility types (`Omit`).
- **Decision & justification:** Payload is `Omit<SavedLocation, 'status' | 'error'>` and the reducer sets
  `status: 'success'` itself — the student's answer to "who guarantees the status": "тогда я могу
  создавать объект { ...action.value, status: ..., error: undefined }" in the reducer.
- **Concepts explained:** Reducer input (current state + action = `type` + payload) and output (new
  state); immutable array updates — `map` to replace one item, `filter` to remove, spread to add — and
  which array methods mutate; why a counter outside the reducer makes it impure (StrictMode double calls,
  tests, ids reset after reload); a return-type annotation lets TS catch wrong shapes; `as` switches type
  checking off; unsafe optional chaining inside a spread.
- **TODO:** Reducer unit tests; `success` payload still allows `weather: undefined`; behaviour for an
  unknown `id` (currently returns the list unchanged) to be confirmed in a test; editor format/lint on
  save set up (Oxc extension, not Prettier).
