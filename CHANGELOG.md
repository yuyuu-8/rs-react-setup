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

## 2026-12-15 — Reducer tests: first tests and shared test data

- **Did:** Started `src/tests/reducer.test.tsx` with Arrange / Act / Assert tests for `add` and `delete`
  (3 tests green). Fixed a TS error from literal widening (`state` now typed `SavedLocation[]`) and
  `fetchedAt` values (numbers, as in the model). Oxlint `max-lines-per-function` warned (70 > 50 lines in
  the `describe` callback) because the same location object was written out three times.
- **Options considered:** Shared test data declared above `describe`; one `describe` block per action;
  disabling the rule for `src/tests/` in `.oxlintrc.json`. Criteria: how many places change when the model
  gains a field, whether the option fixes the cause or hides the message, readability of `pnpm test`
  output. CI requires lint with no warnings.
- **Decision & justification:** Shared test data above `describe` — "чтобы не было повторов, это решает
  причину, а не просто замалчивает как в случае внесения в исключения".
- **Concepts explained:** Test anatomy (`describe` / `it` / `expect`, Arrange–Act–Assert, naming a test by
  the behaviour it checks); `toEqual` (deep content) vs `toBe` (same reference) vs `toHaveLength`;
  `toEqual` treats missing and `undefined` fields as equal (`toStrictEqual` does not); TS widens literals
  in an unannotated object to `string`; `Date.now()` is milliseconds since 1970-01-01 UTC, and tests use
  fixed numbers instead so results are deterministic.
- **TODO:** Rename the `delete` test; make it prove "the others stay" (more than one item); tests for
  `refresh`, `success`, `error`, immutability and an unknown `id`.

## 2026-12-16 — Reducer tests completed; unknown `id` behaviour

- **Did:** Reducer tests now use a two-item list (London + Minsk), so each test also proves the other
  item is untouched; the `success` test starts from an `error` state, so it proves the status change, the
  new weather and the cleared `error`; removed redundant `length` checks (full `toEqual` covers length),
  which kept the `describe` callback under the 50-line lint limit; added an immutability test
  (`not.toBe(state)` + `state` equals a reference built from the original objects). 7 tests green.
- **Options considered:** For an action whose `id` is not in the list — throw an error, return a new
  array (current `map` behaviour), or return the same `state`. Criteria: is it a programmer error or a
  normal user situation (a late response for a deleted city); a `throw` in a reducer is a render error
  (React runs reducers while rendering) and would hit the Error Boundary; Feature 6 requires ignoring
  stale responses; a new array means a re-render with nothing changed.
- **Decision & justification:** Return the same `state` — "это нормальная работа и нам нужно
  игнорировать устаревший ответ, лучше вернуть тот же массив, чтобы не было лишнего рендера".
- **Concepts explained:** Mutating the code on purpose to check that a test fails (manual mutation
  testing); `map` always returns a new array even when nothing matched; `dispatch` queues the action and
  React computes the new state during render.
- **TODO:** Implement and test the unknown-`id` behaviour (`toBe(state)`); the effect must ignore stale
  responses (Feature 6); commit the tests.

## 2026-12-16 — Unknown `id` implemented; parametrized tests

- **Did:** The reducer returns the same `state` when `delete` / `refresh` / `success` / `error` get an id
  that is not in the list (a helper built on `Array.some`). Tests: a separate `describe('unknown id')` with
  `it.each<ReducerAction>` over the four actions, each expecting `toBe(state)`; `ReducerAction` is now
  exported. 11 tests green, lint clean, reducer coverage 95% (only `default` uncovered).
- **Options considered:** For the extra tests over the 50-line limit — several `describe` blocks,
  `it.each`, or both. For typing the table (TS widened `type` to `string`) — a typed constant per action,
  a type parameter on `it.each` (needs `ReducerAction` exported), or `as const`. Criteria: where a typo is
  reported, extra lines, whether `ReducerAction` is needed outside the reducer later (`dispatch` callers).
- **Decision & justification:** `describe('unknown id')` + `it.each` — "так короче и семантически
  логичнее объединить одинаковые действия в одну функцию, в которой только переменные меняются". Typed
  via `it.each<ReducerAction>`.
- **Concepts explained:** `it.each(table)(name, fn)` runs one test per row; `$field` in the name
  template is filled from the row; literal widening applies to any table declared away from the call.
- **TODO:** Test names for the `it.each` rows (template fields don't exist in the row — all four print
  `reducer(undefined) → undefined`); rename the helper and the `payload` parameter; commit.

## 2026-12-16 — Reducer step closed

- **Did:** `it.each` rows now have distinct names (`reducer($type) → same array`); the test parameter
  is named `action`, matching the reducer's signature; the helper is renamed to
  `checkIfHaveLocationWithId`. All checks green: `tsc`, `lint`, `format`, `verify:harness`, 11 tests,
  reducer coverage 95% (only the unreachable `default` branch uncovered).
- **Options considered:** Naming only — no design choice in this step.
- **Decision & justification:** Unresolved (not student's call) — no decision point in this step.
- **Concepts explained:** `$field` placeholders must match fields of the row, otherwise they print
  `undefined`; "payload" means the data inside an action, not the whole action; boolean helpers are
  often named `is…` / `has…` so conditions read as questions; TS infers the element type in `some` /
  `map` / `filter` callbacks.
- **TODO:** Commit and push; check the CI run on the PR; choose the next step (`useLocalStorage` or
  search + fetch); the `default` branch coverage question.

## 2026-12-16 — Next step: search before persistence

- **Did:** Reducer work committed (`0d8b6dc`). Chose the order of the next steps; no code yet.
- **Options considered:** `useLocalStorage` first vs the search (input, units selector, Open-Meteo request,
  search statuses) first. Criteria: what can be seen in the browser right after the step, where saved
  locations would come from without a search, which step depends on the other.
- **Decision & justification:** Search first — "чтобы сначала хоть какие-то результаты получать, а потом
  уже связывать их с хранилищем".
- **Concepts explained:** —
- **TODO:** Explore the Open-Meteo API; plan the search slice (components, state, where the request
  lives).

## 2026-12-16 — Open-Meteo exploration; temperature units

- **Did:** Explored the API in the browser, no code. Geocoding (`/v1/search?name=…`) gives `name`,
  `latitude`, `longitude`; the forecast (`/v1/forecast?…&current=temperature_2m,weather_code`) gives the
  temperature and weather code; `fetchedAt` comes from `Date.now()`. A partial name returns several
  matching cities (seen with a larger `count`); a non-existent city returns HTTP 200 with no `results`
  field — not an HTTP error, so it is shown to the user as "nothing found".
- **Options considered:** `SavedLocation.weather.tempC` vs "fetch in the selected units": (A) rename the
  field to `temp` and store the value in the selected units — breaks the fixed shape; (B) always store
  °C and convert when displaying by the location's `units`; (C) store whatever came back in `tempC` — the
  field name lies for `imperial`. Criteria: the fixed `SavedLocation` shape (Feature 4), "fetch in the
  selected units" (Feature 3), whether stored data is honest, where the conversion lives and how it is
  tested.
- **Decision & justification:** (B) — always store Celsius in `tempC` and convert for display: "любой
  подумает, что это Цельсий, поэтому хранить там Фаренгейты странно". The conversion happens in the
  result component; test: with `imperial` the UI shows °F, not the stored `tempC` value.
- **Concepts explained:** An empty search result is a successful response with missing data, so it must
  be checked in the response body, not via the HTTP status.
- **TODO:** Confirm how (B) relates to Feature 3's "fetch in the selected units"; which city to take when
  the geocoding returns several; where the °C→°F conversion function lives.

## 2026-12-16 — Units revised: fetch in selected units, store °C; conversion as pure functions

- **Did:** Planning only, no code.
- **Options considered:** Keep (B) "always fetch °C" and explain the deviation from Feature 3 in the PR,
  or fetch in the selected units and normalise to °C before storing. Conversion inside the result
  component vs a separate pure function. Criteria: the letter of Feature 3, an honest `tempC`, how the
  conversion is tested, reuse in the saved-locations list.
- **Decision & justification:** Fetch in the selected units and convert to °C before storing, converting
  back for display — "если по заданию нужно запрашивать в выбранных, то будем дважды переводить".
  Conversion lives in a separate pure function (tested like the reducer, reusable for the saved list).
- **Concepts explained:** —
- **TODO:** Which geocoding result to use (first vs exact name match) — check how results are ordered
  (not by `id`: 625144, 2330100, 360686…); both conversion directions (°F→°C to store, °C→°F to show) and
  rounding.

## 2026-12-16 — Rounding and which geocoding result to use

- **Did:** Planning only. Checked in Node: 32.3 °F → °C gives `0.16666666666666508`; `0.1 + 0.2` is
  `0.30000000000000004`. Checked the geocoding order on real data: not by `id` and not strictly by
  population (Minhang, 2.7M, is 4th) — the API ranks by relevance, so the first result is its best guess.
- **Options considered:** Round when storing vs when displaying; `Math.round` (number) vs `toFixed`
  (string). First geocoding result vs an exact name match. Criteria: precision lost across repeated
  conversions, the result type each method returns, what the user most likely meant (e.g. "Paris").
- **Decision & justification:** Round only when displaying — "если округлять при сохранении, есть риск
  при нескольких сменах единиц получить другую температуру, хотя фактически она не менялась". Use
  `toFixed` — "возвращает строку, и это удобнее для вывода". Take the first city — "первый город более
  крупный и узнаваемый, с большей вероятностью человек искал именно его, а если нет — сам введёт больше
  символов, чтобы уточнить".
- **Concepts explained:** Floating-point numbers are stored approximately in binary; compare floats in
  tests with a tolerance (`toBeCloseTo`), not `toBe`.
- **TODO:** Write the two conversion functions (°F→°C, °C→°F) in `src/libs/` with tests: known points
  (32/0, 212/100, −40) and a round trip.

## 2026-12-16 — Temperature converter

- **Did:** `src/libs/temp-converter.ts` with `celsiusToFahrenheit` / `fahrenheitToCelsius` (pure, no
  rounding) and `src/tests/temp-converter.test.ts`: known points 32 °F → 0 °C, 100 °C → 212 °F, −40, and a
  °F → °C → °F round trip. Review: the round trip passes with `toEqual` only by luck for 32.3 (320 of
  1501 values from −40.0 to 110.0 °F come back inexact, e.g. −39.9 → −39.900000000000006); the −40 test
  compared the two functions with each other, so two identically broken functions (`NaN`) would pass.
- **Options considered:** How to show a value that rounds to zero from below (`(-0.04).toFixed(1)` is
  `"-0.0"`): leave it or drop the minus. Deferring it to the display step was offered.
- **Decision & justification:** Show `0` without a minus — "-0 выглядит странно"; decided now rather than
  deferred.
- **Concepts explained:** In a test, the expected value must be known in advance, not computed by other
  code under test; −40 °F = −40 °C is a fixed point of the two scales; `toEqual` treats `NaN` as equal to
  `NaN`.
- **TODO:** Round-trip test with `toBeCloseTo` on a value like −39.9; compare each function with −40;
  a display-formatting function (round, convert, no "−0"); commit.

## 2026-12-16 — Temperature display formatting: plan

- **Did:** Converter tests fixed (each function compared with −40; round trip on −39.6 with
  `toBeCloseTo`) and committed (`53f1739`). Planned the display-formatting function, no code yet.
- **Options considered:** Formatting inline in the component vs a pure function in `src/libs/`. Where to
  detect "minus zero": compare the raw number with 0 (`-0.04 === 0` is `false`), compare after rounding,
  or check the string returned by `toFixed`.
- **Decision & justification:** A separate function in `src/libs/` — "форматирование понадобится в
  нескольких местах, выносим". Detect minus zero on the string returned by `toFixed`.
- **Concepts explained:** `-0 === 0` is `true`, but the minus in `"-0.0"` comes from a small negative
  number (e.g. −0.04), which is not equal to 0 before rounding.
- **TODO:** Define the formatter's inputs and output; write it with tests (incl. the minus-zero case).

## 2026-12-16 — Temperature formatting implemented

- **Did:** `tempFormatter(tempC, units)` in `src/libs/temp-converter.ts`: converts °C → °F for
  `imperial`, rounds with `toFixed(1)`, shows zero as `0.0` (checked via `+result === 0`, which also
  catches `"-0.0"`), appends `°C` / `°F`. Tests cover the student's table: 0.1666… imperial → `32.3 °F`,
  metric → `0.2 °C`, −0.04 and 0.04 → `0.0 °C`, −5.5 → `-5.5 °C` (a real minus is kept).
- **Options considered:** A default `units = 'metric'` vs a required argument (criterion: every caller
  has `units`; a default hides a forgotten argument from TS). Function name as an action
  (`formatTemperature`) vs `tempFormatter`; keeping formatting in `temp-converter.ts` vs its own file.
- **Decision & justification:** Remove the default so TS reports a missing `units`. Keep the names and
  the file — "мне всё логично".
- **Concepts explained:** `+str` converts a string to a number, so the zero check does not depend on the
  number of decimals; default parameters can hide missing arguments at call sites.
- **TODO:** Save the signature change and pass `'metric'` in the tests; commit; plan the search
  (components, search state, where the API request lives).

## 2026-12-16 — Search plan: component state and the API layer

- **Did:** Planning only. Formatter default removed and committed (`be550f8`).
- **Options considered:** Where the query text and units live (each control vs a common parent with the
  Search button). The request code: inline in `useEffect`, a plain async function in `src/libs/`, or a
  custom hook — split into "how to request" (two `fetch` calls + mapping the response) and "when to
  request" (Search click / `status: 'loading'`, stale responses, `dispatch`). Criteria: which values are
  needed together at submit time; whether the layer needs React; mocking the network in tests (Feature 8).
- **Decision & justification:** `SearchBar` holds the query text, the units and the Search button. The
  "how to request" layer is plain async functions in `src/libs/` — React is only needed once the state is
  updated ("до этого момента React не нужен"), and "проще замокать async-функцию".
- **Concepts explained:** Separating data fetching (no React) from deciding when to fetch (effects,
  hooks).
- **TODO:** Search state tool (`useReducer` chosen, justification pending); whether changing units
  starts a new search; one hook or two for "when to request" (search vs saved-item refresh).

## 2026-12-16 — Search state tool: `useReducer`

- **Did:** Planning only.
- **Options considered:** `useState` with one object vs `useReducer` for the search (one search, not a
  list; statuses: not searched yet / searching (query) / found (result) / error (message)). Criteria:
  number of transitions compared with the saved list, expressing "status + its own data", testing the
  transition logic. Changing units: starts a new search vs only applies to the next Search click.
- **Decision & justification:** `useReducer` — "reducer — чистая функция и может быть протестирован
  простым вызовом и мок-данными". Changing units does not start a request; only the Search click does.
- **Concepts explained:** `dispatch` is not an argument by itself — `useState`'s setter can also be
  passed down to `SearchBar`.
- **TODO:** Whether a units switch re-renders the already shown result in the new units (and which units
  are stored on Save); justification for two hooks (search vs saved-item refresh).

## 2026-12-16 — Units switch behaviour; two fetch hooks

- **Did:** Planning only.
- **Options considered:** After a search, the units switch either only affects the next search or also
  re-formats the shown result. Criterion: which `units` a location is saved with (Feature 2: "units apply
  to this search and are stored with the resulting saved location"). One hook vs two for "when to
  request": search starts from a Search click with text + units and needs geocoding; a saved item starts
  from `status: 'loading'` and already has coordinates.
- **Decision & justification:** The switch re-formats the shown result and sets the units the city is
  saved with — "переключатель будет влиять на то, с какими единицами сохранится город в список, значит
  будем менять форматирование при переключении"; no new request (`tempC` is stored in °C anyway). Two
  hooks — "для сохранённого уже есть вся информация о городе, нужно только обновить погоду".
- **Concepts explained:** —
- **TODO:** Units are now needed outside `SearchBar` (result block, Save) — decide where the units state
  lives; define the API functions' inputs/outputs.

## 2026-12-16 — Units state placement; API functions contract

- **Did:** Planning only.
- **Options considered:** Where the units state lives now that the result block and Save also need it
  (inside `SearchBar` vs the nearest common parent). API functions: geocoding output, weather output
  shape (raw API vs `SavedLocation['weather']`), "not found" as `null` vs a thrown error, handling
  `response.ok`, cancellation. Reading: MDN Fetch (checking response status), MDN `AbortController`.
- **Decision & justification:** Units move to `App`, the common parent. Geocoding returns the first
  result's coordinates and the city name; "not found" → `null`, "чтобы показать пустой поиск, а не
  ошибку поиска"; a non-ok response → throw. The weather function converts °F → °C itself, so its
  output is already `SavedLocation['weather']`. Both functions take an `AbortSignal` — "эффект создаёт
  AbortController, передаёт его signal в функцию, а в функции очистки вызывает abort()".
- **Concepts explained:** `fetch` resolves on HTTP 404/500 — only a network failure rejects. A
  contradiction was resolved: a field named `tempC` must never hold °F, even for a moment.
- **TODO:** Function bodies, then tests with mocked `fetch`.

## 2026-12-16 — API function signatures

- **Did:** Student wrote signatures in `src/libs/weather-api.ts` (bodies empty, not committed):
  `geocode(query, signal): Promise<GeoResult | null>` and
  `fetchWeather(location: GeoResult, units, signal): Promise<NonNullable<SavedLocation['weather']>>`,
  with `GeoResult = Pick<SavedLocation, 'name' | 'latitude' | 'longitude'>`.
- **Options considered:** The `units` parameter in the API's vocabulary (`celsius`/`fahrenheit`) vs the
  app's `Units` (who translates one into the other); four positional params vs a coordinates object
  (risk of swapping two `number`s); naming the repeated result type. Reading: TS Handbook → Utility
  Types (`NonNullable`).
- **Decision & justification:** `units` uses the app's type, so the function maps it to the API value
  itself; coordinates are passed as one object; the result type is named `GeoResult`. Object parameter:
  "при позиционной передаче их легко переставить, и TS смолчит; у объекта поля именованные … а результат
  geocode входит в fetchWeather без распаковки". `GeoResult` moves to `src/types/` — "договорённость
  «файлы по типу» важнее соседства с функцией". `fetchWeather` keeps `GeoResult` as input (not narrowed
  to coordinates) — "лишний name ничему не мешает". Abort: the pending `fetch` rejects with
  `AbortError`; the API functions do not catch it — "чтобы хук по name === 'AbortError' отличил «мы
  отменили» от настоящего сбоя".
- **Concepts explained:** `Pick`, `NonNullable`, `T | null` in a return type documents "may be not
  found"; structural typing (a `SavedLocation` is accepted where `GeoResult` is expected).
- **TODO:** —

## 2026-12-16 — `geocode` body (review)

- **Did:** Student wrote `geocode`: `encodeURIComponent`, `count=1`, `fetch` with `signal`, throw on
  `!response.ok`, missing/empty `results` → `null`, returns only `name/latitude/longitude`.
- **Options considered:** Typing the parsed JSON (`response.json()` returns `any`): annotate with an
  interface for the API response vs check the shape at runtime. Criteria: what TS actually verifies,
  what happens if the API changes shape, cost.
- **Decision & justification:** Interface `GeocodingResponse` as the type of `data` — "ловит реальный
  риск этого файла (мои же опечатки data.result/lattitude) дёшево и без тестов"; aware that it is "обещание
  о форме, а не проверка сервера", so an API format change would fail only at runtime. Imports stay
  per-file (no barrel); `GeoResult` moved to `src/types/geo-result.model.ts`.
- **Concepts explained:** `response.json()` is `Promise<any>`, so `data` silently disables type checks;
  `json()` can also reject with `AbortError` if aborted mid-body.
- **TODO:** `fetchWeather` body (not written yet). The plan described for it (return the units with the
  temperature so `tempFormatter` knows them) conflicts with the logged decision (convert to °C inside,
  output `{ tempC, code, fetchedAt }`) — student to reconcile against `saved-location.model.ts`.

## 2026-12-17 — `fetchWeather` implemented

- **Did:** Student wrote `fetchWeather` and `ForecastResponse`: URL from `location` coordinates,
  `current=temperature_2m,weather_code`, `temperature_unit` from a `UNIT_TO_API` map; throw on
  `!response.ok`; returns `{ tempC, code, fetchedAt: Date.now() }`. tsc, lint and format are clean.
- **Options considered:** Reconciled the earlier plan (return units with the temperature) with the
  logged decision (convert inside, `tempC` always °C).
- **Decision & justification:** Units are used twice — "temperature_unit=${UNIT_TO_API[units]} — 1-е
  использование units. tempC — 2-е: если imperial, API вернул °F, привожу к °C через
  fahrenheitToCelsius"; `AbortError` is not caught.
- **Concepts explained:** —
- **TODO:** Choose how to mock the network in tests; tests for both functions.

## 2026-12-17 — Network mocking in tests: `vi.spyOn(globalThis, 'fetch')`

- **Did:** Planning only — test scenarios listed for `geocode` and `fetchWeather`.
- **Options considered:** `vi.stubGlobal('fetch', vi.fn())` vs `vi.spyOn(globalThis, 'fetch')` vs MSW.
  Criteria: what is replaced (the function vs the network response), asserting the URL and `signal`,
  cleanup between tests, reuse in hook/component tests, cost of a dependency. Reading:
  `docs/README.md` → Vitest; Vitest Mocking → Globals, `vi.spyOn`; MSW quick start.
- **Decision & justification:** `vi.spyOn(globalThis, 'fetch')` — "позволяет утверждать, с каким URL и
  signal звали fetch (imperial → temperature_unit=fahrenheit), чисто снимается через
  vi.restoreAllMocks() и не тянет зависимость"; MSW is closer to behaviour testing but is an extra
  library. Cleanup in `afterEach`.
- **Concepts explained:** `as const` keeps literal types (`'celsius' | 'fahrenheit'` instead of
  `string`); a new `Units` member is caught by TS at the indexing line (or at the declaration with a
  `Record<Units, …>` type). Expected values in tests must be computed independently of the code under
  test.
- **TODO:** Write the tests; cover `fetchedAt`, `code`, both "not found" inputs; the mock must reject
  with `AbortError` itself (it does not react to the signal).

## 2026-12-17 — API function tests

- **Did:** Student wrote `src/tests/weather-api.test.ts` (9 tests): `fetch` mocked with
  `vi.spyOn(globalThis, 'fetch')` returning real `Response` objects; URL + `signal` asserted;
  `it.each` for "no `results`" / "empty `results`"; non-ok → throws; `AbortError` propagates
  (`rejects.toBe(err)`). 30 tests pass; lint, format, tsc clean; `weather-api.ts` fully covered.
- **Options considered:** Expected °C computed independently vs via `fahrenheitToCelsius`;
  `fetchedAt` via `expect.any(Number)` vs fake timers; mock response as a real `Response` vs a
  hand-made object.
- **Decision & justification:** 50 °F → 10 °C, "ожидаемое число известно заранее, баг в
  fahrenheitToCelsius его не «подкрасит»"; fake timers — "ловит и «забыла поле», и «положила строку»";
  real `Response` — "даёт рабочие .ok, .status, .json() без as/any". Abort test, in the student's words:
  "проверяет ровно одно — что функция её не проглатывает, а прокидывает наверх".
- **Concepts explained:** A mocked `fetch` ignores the signal, so the abort test only checks
  propagation.
- **TODO:** Review points: fake timers used in only one of the two `fetchWeather` success tests;
  `forecastUrl` hard-codes coordinates separately from `location`; exact-URL assertions depend on
  query-param order.

## 2026-12-17 — API tests review closed; search reducer draft

- **Did:** `forecastUrl` now derives coordinates from `location`; committed as `f222624`. Search
  reducer drafted as tables (no code): statuses `idle / loading / found / notFound / error`; actions
  `SEARCH_START`, `SEARCH_FOUND (GeoResult)`, `SEARCH_EMPTY`, `SEARCH_ERROR (string)`, `SEARCH_RESET`.
- **Options considered:** Fake timers in both success tests vs one; exact URL vs `stringContaining`.
- **Decision & justification:** `expect.any(Number)` kept in the imperial test — "точное время
  зафиксировано в metric … логика fetchedAt одна на обе ветки". Exact URL kept — "точный query-string —
  это контракт, который я сверила с живым API". Hidden coupling fixed — "причина будет неочевидна".
- **Concepts explained:** —
- **TODO:** Review of the draft: the search must also show weather (found holds only `GeoResult`);
  optional fields allow impossible states (discriminated union?); what the effect watches if
  `SEARCH_START` carries no query; late actions when not `loading`; whether `SEARCH_RESET` is needed;
  action naming consistency with the saved-locations reducer.

## 2026-12-17 — Search reducer: state and actions revised

- **Did:** Planning only — tables revised after review.
- **Options considered:** What `found` holds (location only vs location + weather); optional fields vs
  a discriminated union for the state; what triggers the search effect (same query twice, retry); late
  actions; keeping `SEARCH_RESET`; action naming. Reading: `docs/hooks.md` → `useEffect` dependencies.
- **Decision & justification:** `found` holds `Omit<SavedLocation, 'status' | 'error'>` — "found.value
  скармливается в add.value без перекладки". State is a discriminated union: `idle`, `loading { query }`,
  `found { value }`, `notFound`, `error { message, query }` — "`{ status: 'found' }` без данных станет
  непредставим". Actions `start (query)`, `found`, `empty`, `error (message)`; `found/empty/error`
  outside `loading` return the same state — "то же правило, что для неизвестного id … защита от гонки
  ответов". `SEARCH_RESET` removed — "в задании и UI нет сценария сброса". Naming aligned with the saved
  reducer (`type` + `value`). Repeat search: a submit counter (nonce) proposed.
- **Concepts explained:** —
- **TODO:** Open from review: who creates `id` (and when); `units` in `found` vs units state in `App`
  (two sources of truth?); units in effect dependencies vs "units change does not start a request";
  whether the nonce is needed given that each `start` returns a new state object.

## 2026-12-17 — Search reducer: final shape (id, units, effect trigger)

- **Did:** Planning only — final tables for the search reducer.
- **Options considered:** Where `id` is created (hook on result vs Save handler); `units` stored in
  `found` vs read from `App`; effect dependencies (App state vs the search state snapshot) and repeated
  identical searches (nonce vs a new state object per `start`). Reading: react.dev → `useEffect` →
  object dependencies.
- **Decision & justification:** `id` is created in the Save handler — "раздавать id каждому найденному
  городу, который, может, никогда не сохранят, — мусор". `found` holds no `units` — "второй источник
  правды, который придётся синхронизировать"; `found.value` is
  `Omit<SavedLocation, 'status' | 'error' | 'id' | 'units'>`. Units are frozen in the `start` payload
  `{ query, units }`; `loading` and `error` carry `query` + `units`; `error`'s payload stays a string,
  the reducer copies `query`/`units` from `loading`. No nonce — "case 'start' возвращает новый объект
  loading на каждый диспатч … эффект перезапустится без отдельного счётчика". Retry re-dispatches
  `start` with the frozen `query` + `units`.
- **Concepts explained:** —
- **TODO:** `weather` is optional in `SavedLocation`, so `found.value.weather` may be `undefined`;
  name the result type; write the reducer + tests.

## 2026-12-17 — Search reducer implemented

- **Did:** Student wrote `src/types/found-city.model.ts`
  (`FoundCity = GeoResult & { weather: NonNullable<SavedLocation['weather']> }`),
  `src/libs/search-reducer.ts` (state/action unions, guards on `found/empty/error`, `assertNever` in
  `default`) and `src/tests/search-reducer.test.ts` (9 tests: transitions, `error` copies
  `query`/`units`, late actions return the same object, two identical `start`s give different objects,
  unknown action throws). 39 tests pass; lint, format, tsc clean; search reducer fully covered.
- **Options considered:** Making `weather` required (`NonNullable`, as in `fetchWeather`); naming the
  type; covering `default`.
- **Decision & justification:** Weather made required via `NonNullable` on a named `FoundCity` type;
  `default` uses `assertNever` so a missing case fails at compile time.
- **Concepts explained:** —
- **TODO:** Review points: late-action guard tested only from `idle`; test inputs built via the reducer
  itself (`loadingState()`); `as unknown as SearchAction` in the unknown-action test; `reducer.ts`
  name vs `search-reducer.ts`.

## 2026-12-17 — Search reducer review closed

- **Did:** Late-action tests now cover every non-loading state × every late action (12 cases); test
  inputs are literals instead of states built by the reducer; the `as unknown as` test removed;
  `reducer.ts` → `saved-reducer.ts` (tests renamed too). 47 tests pass; lint, format, tsc clean.
  `search-reducer.ts` coverage 85.7% — only the unreachable `assertNever` lines are uncovered.
- **Options considered:** Keep the unknown-action test (double cast, 100% coverage) vs rely on the
  compiler; keep vs rename `reducer.ts`.
- **Decision & justification:** Test removed — "полноту case уже гарантирует компилятор через
  assertNever, рантайм-ветка типизированным кодом недостижима, а двойное приведение нарушает правило
  «без обходов типов»". Renamed "для симметрии". On a forgotten `case`: "узнаю на этапе компиляции …
  assertNever(action) не скомпилируется".
- **Concepts explained:** Narrowing a discriminated union after a guard; mutation thinking for guard
  tests.
- **TODO:** Commit; plan the search hook.

## 2026-12-17 — Search hook `useSearch` (plan + first version)

- **Did:** Search reducer step committed (`c4b507c`). Student planned and wrote
  `src/hooks/use-search.ts`: `useReducer(searchReducer)`, `search(query, units)` (trims, ignores empty
  input), `retry()` (re-dispatches `start` from `error`), an effect on the search state that runs only in
  `loading`, calls `geocode` → `fetchWeather`, dispatches `empty` / `found` / `error`, aborts in
  cleanup and ignores `AbortError`. Lint, format, tsc clean; no tests yet.
- **Options considered:** Hook interface (`[state, dispatch]` vs named functions); effect behaviour in
  non-loading states; two awaits and abort between them; what to do with `AbortError`; `unknown` →
  string without `as`. Reading: `docs/hooks.md` → `useEffect`, Custom Hooks; react.dev → Fetching data
  with Effects.
- **Decision & justification:** `{ state, search, retry }` — "App/SearchBar не должны знать форму
  действий". Effect exits unless `loading`. `AbortError` is swallowed — "это намеренная отмена (новый
  поиск/размонтирование), а не сбой". Message via `err instanceof Error ? err.message : String(err)`.
- **Concepts explained:** —
- **TODO:** Review: a stale response dispatching into a new `loading`; `instanceof DOMException` across
  environments; human-readable error text (Feature 3); why `useCallback`; hook tests.

## 2026-12-17 — `useSearch` revised after review; hook test plan

- **Did:** Student added an `ignore` flag (set in cleanup, checked after each `await` and in `catch`),
  removed `isAbort`/`DOMException`, removed `useCallback`, replaced technical errors with one
  human-readable `ERROR_MESSAGE` (raw error logged with `console.error`). Lint, format, tsc clean. Test
  scenarios listed (idle, found, notFound, geocode 500, forecast 500, empty input, Berlin→Paris race,
  unmount during loading, retry).
- **Options considered:** Stale-response protection (reducer guard vs `ignore`); detecting abort by
  error type vs by the effect's own state; where technical errors become human text (API, hook,
  component); whether `useCallback` is needed.
- **Decision & justification:** `ignore` — "опоздавший found от Berlin пройдёт охранник (статус-то снова
  loading)"; abort detected via `ignore` — "тип ошибки не смотрю вообще". Human text in the hook — "это
  граница между API (технический текст нужен мне в тестах и логах) и UI". `useCallback` removed — "нет
  мемоизированного потребителя". Empty input: the hook does nothing; blocking the button is
  `SearchBar`'s job.
- **Concepts explained:** A resolved promise cannot be aborted — only pending work; `instanceof` across
  jsdom/Node realms.
- **TODO:** `console.error` vs "the console stays clean" (Feature 3); hook tests.

## 2026-12-17 — `useSearch` tests (first version)

- **Did:** `console.error` removed from the hook; `ERROR_MESSAGE` exported. Student wrote
  `src/tests/use-search.test.ts` (9 tests: idle, found, notFound, geocode 500, forecast 500, blank
  query, Berlin→Paris race with `Promise.withResolvers`, abort on unmount via `signal.aborted`, retry).
  56 tests pass; lint and format clean; **tsc fails**: `Promise.withResolvers` is not in `lib: ES2022`.
- **Options considered:** Meaning of "the console stays clean"; what is observable after unmount in
  React 18+ (no warning any more); literal vs imported expected message.
- **Decision & justification:** `console.error` removed — "«Чисто» = ничего красного … Технический
  текст на экран не идёт, лог не нужен". Unmount checked via `signal.aborted` — "наблюдаемый след того,
  что abort() отработал". `ERROR_MESSAGE` imported — "один источник, тест не разойдётся с кодом".
- **Concepts explained:** —
- **TODO:** Fix the tsc error (lib vs a hand-written deferred). Mutation check by the coach: with all
  three `if (ignore) return;` removed, all 9 hook tests still pass — the race test resolves Berlin after
  Paris is already `found`, so the reducer guard, not `ignore`, rejects it. Student to rework the test.

## 2026-12-17 — `useSearch` tests: tsc fixed, race test reworked

- **Did:** `Promise.withResolvers` replaced by a hand-written `deferred()` helper (`lib` stays ES2022);
  the race test now holds both geocoding answers, resolves Berlin while Paris is still `loading`, then
  resolves Paris. 56 tests pass; lint, format, tsc clean.
- **Options considered:** Raise `lib` to ES2024 vs a hand-written deferred.
- **Decision & justification:** Hand-written deferred (no reason stated in chat; choice visible in
  code) — justification not asked explicitly; Unresolved (not student's call).
- **Concepts explained:** Mutation testing per line. Coach's mutation run: removing all three
  `if (ignore) return;` now fails the race test ✓; removing any single one still passes — line 32
  covers line 38, and line 41 (`catch`) is never reached because the mocked `fetch` ignores the signal.
- **TODO:** Decide whether each `ignore` check needs its own test (especially the `catch` one, which in
  a real browser runs on every superseded search).

## 2026-12-17 — `useSearch`: per-line `ignore` tests

- **Did:** Student added two tests: a stale result at the weather step, and a mock that rejects with
  `AbortError` on the signal's `abort` event (superseded request must not show an error). 58 tests
  pass; lint, format, tsc clean.
- **Options considered:** One combined test vs a test per `ignore` check. Reading: MDN AbortSignal
  `abort` event.
- **Decision & justification:** A test per check (chosen in code; reason not stated in chat).
- **Concepts explained:** Coach's per-line mutation run: line 41 (`catch`) is now caught ✓; removing
  line 38 alone still passes — in the "weather step" test Paris starts before Berlin's geocoding
  continuation runs, so Berlin stops at line 32; removing line 32 alone still passes — line 38 covers
  it, except in the stale "not found" path (`empty` dispatch).
- **TODO:** Student to run the mutation themselves and fix the weather-step test; decide on the stale
  `empty` case; commit.

## 2026-12-17 — `useSearch`: every `ignore` check has its own test

- **Did:** The weather-step test now flushes between the Berlin and Paris searches so Berlin reaches
  `fetchWeather` first; the first race test now covers a late _empty_ geocoding answer. 58 tests pass;
  lint, format, tsc clean. Coach's mutation run: removing line 32, 38 or 41 alone each fails exactly
  its own test.
- **Options considered:** —
- **Decision & justification:** The stale `empty` path gets its own test (chosen in code).
- **Concepts explained:** `await` continuations run later as microtasks, so two synchronous `act`
  calls leave no time for the first chain to progress.
- **TODO:** Commit; plan the first components.

## 2026-12-17 — Component plan for search

- **Did:** Hook + tests committed (`17bdb54`). Planning only: tree `App` → `SearchBar`, `UnitsToggle`,
  `SearchResult` → `ResultCard`.
- **Options considered:** Where `useSearch` is called; units toggle inside `SearchBar` vs separate;
  who maps the five statuses to UI; where Save lives. Reading: react.dev → Thinking in React (steps
  3–5).
- **Decision & justification:** `useSearch` and `units` in `App` — "state нужен SearchResult, search —
  SearchBar, а их ближайший общий родитель — App". `SearchBar` holds only `query` and calls
  `onSearch(query)`; `App` adds the units — "единицы замораживаются ровно в момент нажатия".
  `UnitsToggle` is separate — "от него зависят и карточка, и (позже) список сохранённых".
  `SearchResult` switches on status — "App остаётся тонким, а ResultCard получает только FoundCity".
  Save button in `ResultCard`, handler in `App`. On `flush()`: "setTimeout(…, 0) — это макрозадача … после
  того, как очередь микрозадач опустеет целиком".
- **Concepts explained:** —
- **TODO:** Open from review: "selector sits next to the Search button" vs a separate component;
  `SavedLocation.units` "chosen at search time" vs saving with the current toggle value; Search
  disabled while loading vs superseding a search; showing `weather.code`.

## 2026-12-17 — Units inside the search form; units at search time; `SearchBar`

- **Did:** Student wrote `src/components/SearchBar.tsx`: controlled `query` (`useState`), a `<select>`
  for units inside the form (`units` + `onUnitsChange` props, `isUnits` type guard instead of `as`),
  submit disabled while loading or with a blank query, `<search>` + labelled controls. Lint, format, tsc
  clean; not wired into `App` yet; no tests yet.
- **Options considered:** Units selector inside the form vs a separate component; saved units = units
  at search time (spec comment) vs current toggle; Search disabled while loading vs superseding;
  showing `weather.code`.
- **Decision & justification:** Selector inside the form — "единицы — параметр этого поиска, а
  проверяющий увидит их там, где ждёт"; `UnitsToggle` dropped. Back to the spec — "город сохраняется с
  единицами момента поиска"; `found` will carry `units` copied from `loading` (reducer + tests to
  change). Button disabled while loading — "проще для пользователя, а ignore всё равно нужен для
  размонтирования и повторов". Weather code: Deferred by student — "задание этого не требует, вернусь,
  если останется время".
- **Concepts explained:** —
- **TODO:** What the card shows after a units switch now that saved units are the search-time ones;
  `SearchBar` tests.

## 2026-12-17 — Card units after a switch; `SearchBar` test plan

- **Did:** Planning only — `SearchBar` test scenarios listed (disabled states, click/Enter submit,
  units display and change).
- **Options considered:** Card shows current toggle units vs search-time units; keep the handler guard
  vs rely on the disabled button; hard-coded ids vs `useId`. Reading: react.dev `useId`; RTL `getByRole`,
  `userEvent`; Vitest `vi.fn()`.
- **Decision & justification:** Card shows search-time units — "то, что человек видит, совпадает с тем,
  что сохранится"; `ResultCard` gets `units` from `found`; the toggle only affects the next search
  (supersedes the earlier "switch re-formats the shown result"). Guard kept — "правило «можно ли
  отправить» живёт в обработчике, а disabled на кнопке — просто отображение этого правила … защищает от
  requestSubmit()". Ids stay hard-coded until `SearchBar` is rendered more than once.
- **Concepts explained:** —
- **TODO:** Write the `SearchBar` tests; reducer change (`units` in `found`) + tests.

## 2026-12-17 — `SearchBar` tests

- **Did:** Student wrote `src/tests/search-bar.test.tsx` (9 tests, `userEvent.setup()`, queries by role
  - label name: `searchbox`, `combobox`, `button`; callbacks are `vi.fn()`), incl. a `fireEvent.submit`
    test that bypasses the disabled button. 67 tests pass; lint, format, tsc clean. Coach's mutation:
    removing `if (!canSubmit) return;` fails exactly the bypass test ✓.
- **Options considered:** What a controlled `<select>` shows when the parent callback is a no-op; who
  blocks Enter (disabled button vs handler guard).
- **Decision & justification:** Assert only the `onUnitsChange('imperial')` call — "Значение units
  принадлежит родителю … vi.fn() его не меняет". Bypass test added — "Enter в сценариях 2 и 6 блокирует
  отключённая кнопка, обработчик тут не участвует".
- **Concepts explained:** `<input type="search">` has the `searchbox` role.
- **TODO:** Optional: jest-dom matchers (`toBeDisabled`, `toHaveValue`) are already set up; the
  starter smoke test in `App.test.tsx` will break when `App` is replaced; reducer change (`units` in
  `found`); `SearchResult` / `ResultCard`; wire into `App`.

## 2026-12-17 — Search reducer: `units` in `found`

- **Did:** `found` state now carries `units`, copied from `loading` (as `error` does); the transition
  test starts from an `imperial` loading state so a hard-coded value would fail; guard fixtures
  updated. Committed with `SearchBar` in `38286fb`. 67 tests pass; lint, format, tsc clean.
- **Options considered:** —
- **Decision & justification:** Implements the earlier decision "город сохраняется с единицами
  момента поиска".
- **Concepts explained:** A test value different from the default (`imperial`) makes the copy
  observable.
- **TODO:** `SearchResult` / `ResultCard`: roles for the loading indicator and the error message.

## 2026-12-17 — `SearchResult` and `ResultCard`

- **Did:** Student wrote `SearchResult` (switch on status: `idle` → nothing, `loading` / `notFound` →
  `<output>`, `error` → `role="alert"` + Retry, `found` → `ResultCard`) and `ResultCard` (heading,
  `tempFormatter(tempC, units)`, Save → `onSave(city, units)`), plus 7 tests in
  `src/tests/search-result.test.tsx`. 74 tests pass; lint, format, tsc clean.
- **Options considered:** How tests and screen readers find the loading indicator (role vs text vs
  class); `alert` vs `status` for the error and for "not found"; what `onSave` passes up. Reading: MDN
  ARIA `status` and `alert` roles.
- **Decision & justification:** Loading as a status — "Скринридер вежливо озвучит этот текст". Error →
  `alert` — "ошибка срочная, и alert прерывает скринридер, чтобы человек сразу узнал, что пора нажать
  «Повторить»"; not found → `status` — "нормальный исход поиска (поэтому я и выбрала когда-то null)".
  `onSave(city, units)` — "чтобы App собрал SavedLocation с единицами поиска, не заглядывая в state".
- **Concepts explained:** Live regions inserted together with their text may not be announced by every
  screen reader.
- **TODO:** Wire everything into `App`; replace the starter smoke test.

## 2026-12-17 — Search wired into `App`; first integration test

- **Did:** `App` holds `units` (`useState`), calls `useSearch()`, renders `header` + `main` with two
  labelled sections (Search, Results), `SearchBar` disabled while loading, `onSearch` →
  `search(query, units)`, `SearchResult` with `retry`; `handleSave` is an empty stub. The starter smoke
  test is replaced by an integration test (type → Search → `Loading…` → card `7.4 °C`, loading gone).
  74 tests pass; tsc, format, build, harness OK; lint has 2 warnings (TODO comment, empty
  `handleSave`).
- **Options considered:** What the Save stub does; semantic layout for "a search area and a results
  area".
- **Decision & justification:** Layout — two `section`s labelled by their headings inside `main`
  (chosen in code). Save stub: an empty handler with a TODO comment (chosen in code; reason not
  asked).
- **Concepts explained:** —
- **TODO:** Clear the 2 lint warnings; remove the stale starter comments in `App.tsx` and
  `App.test.tsx`; manual browser check (Berlin, unknown city, offline + Retry, Enter on empty field).

## 2026-12-17 — Save wiring decision; manual browser check

- **Did:** Stale starter comments removed from `App.tsx` and `App.test.tsx`. Manual check with
  `pnpm dev` on the real API (student's report): Berlin → `Loading…` then card "9.0 °C"; unknown city
  → "City not found."; offline → human-readable error + Retry, which worked after reconnecting; empty
  field → Search disabled, Enter does nothing.
- **Options considered:** Remove the stub (prop optional) vs a rephrased stub outside the component vs
  wiring the saved-locations reducer now.
- **Decision & justification:** Wire `useReducer(savedReducer, [])` in `App`; `handleSave` dispatches
  `add` with `{ ...city, id: crypto.randomUUID(), units }` — "код делает ровно то, что заявлено, и в
  Feature 4 переделывать ничего не придётся".
- **Concepts explained:** —
- **TODO:** The described change is not in `App.tsx` on disk yet (still the empty `handleSave` with a
  TODO; 2 lint warnings) — check the file was saved.

## 2026-12-17 — Save dispatches `add`; lint clean

- **Did:** `App` now has `useReducer(savedReducer, [])`; `handleSave(city, searchUnits)` dispatches
  `add` with `{ ...city, id: crypto.randomUUID(), units: searchUnits }` (list not rendered yet). 74
  tests pass; lint (0 warnings), format, tsc clean.
- **Options considered:** —
- **Decision & justification:** Units come from the argument — "параметр намеренно назван
  searchUnits, чтобы его нельзя было спутать с units из state App". `status: 'success'` on `add` still
  holds — "сохраняется только found, а там погода уже загружена". Console: "net::ERR_INTERNET_DISCONNECTED
  пишет сам браузер … а приложение само в консоль ничего не пишет".
- **Concepts explained:** Browser network logs vs application logs.
- **TODO:** Commit; Feature 4 plan; a test for "search in metric, switch to imperial, save → °C in the
  list" once the list is rendered.

## 2026-12-17 — Feature 4 plan: saved list, per-item refresh effect

- **Did:** Planning only.
- **Options considered:** (a) one effect for the whole list vs (b) an effect in each list item.
  Criteria: cleanup when an item is removed mid-request, duplicate/aborted requests when another item
  changes, testability, how items reach `dispatch`. Also: component tree, per-status item UI, `key`,
  duplicate saves. Reading: `docs/hooks.md` → `useEffect`; react.dev → Lifecycle of Reactive Effects.
- **Decision & justification:** (b) — "при удалении элемента запрос отменяется сам через очистку при
  размонтировании, а «обновить» у Minsk не трогает запрос Berlin"; (a) rejected — "любое изменение …
  перезапустит его, очистка оборвёт уже идущий запрос Berlin". Tree `App` → `SavedLocations` →
  `SavedLocationItem`; items get `onRemove/onRefresh/onLoaded/onFailed`, not `dispatch`; the effect is
  extracted into `useRefreshWeather(location, onLoaded, onFailed)` for `renderHook` tests.
  `useCallback` in `App` now — "onLoaded и onFailed попадают в зависимости эффекта … любое изменение
  списка перезапустит эффекты у всех элементов". Temperature in `location.units`. `key = location.id` —
  "с индексом … React отдаст компонент со всеми его эффектами и уже идущим запросом другому городу".
  Duplicates: one item, matched by coordinates — "одноимённых городов много"; checked in the reducer
  ("единственный источник правды"); Save shows a disabled "Saved".
- **Concepts explained:** —
- **TODO:** Open from review: effect dependencies of `useRefreshWeather`; reference stability of
  untouched items in `saved-reducer`; how `ResultCard` knows the city is saved; same coordinates with
  different units — duplicate or not.

## 2026-12-17 — Feature 4: dependencies, `isSaved`, duplicate rule

- **Did:** Planning only.
- **Options considered:** Whole `location` vs selected fields as effect dependencies; how `ResultCard`
  learns the city is saved; same coordinates + different units — duplicate or not.
- **Decision & justification:** Dependencies are `id, status, latitude, longitude, units` — "такие
  зависимости переживут редьюсер, который однажды начнёт пересоздавать объекты"; reference stability of
  untouched items to be confirmed with a `toBe` test. `isSaved` computed in `App` and passed down two
  levels — "для такой глубины передача пропсами нормальна". Duplicate = same coordinates **and**
  units — "человек, который сознательно искал в °F, должен получить такую запись".
- **Concepts explained:** —
- **TODO:** The duplicate rule now lives in two places (reducer and `App`'s `isSaved`) — decide how to
  keep them in sync; passing `location` to `fetchWeather` vs listing fields in the dependency array.
  Note: the student said they had seen `saved-reducer.ts` "only on a screenshot"; it is the student's
  own file from 2026-12-15 — asked to read it directly.

## 2026-12-17 — Saved reducer: duplicate rule + reference-stability tests

- **Did:** `add` returns the same state when `isSameLocation` (same latitude, longitude and units)
  matches an existing item; `isSameLocation` exported from `saved-reducer.ts`. Tests: duplicate →
  same array (`toBe`); same city in other units → added; `refresh/success/error` keep untouched items
  as the same objects (`toBe`). 79 tests pass; lint, format, tsc clean.
- **Options considered:** Where the shared rule lives (reducer file vs its own file in `libs/`);
  passing `location` vs primitives into the effect.
- **Decision & justification:** One rule, `isSameLocation`, used by the reducer and by `App`'s
  `isSaved` — "если поменять правило, поменяются обе стороны сразу". Effect gets primitives and rebuilds
  `{ name, latitude, longitude }` inside — "эффект видит только примитивы, и exhaustive-deps попросит
  ровно их".
- **Concepts explained:** —
- **TODO:** Final place for `isSameLocation`; `useRefreshWeather` + tests.

## 2026-12-17 — `useRefreshWeather` + shared `isSameLocation` and `ERROR_MESSAGE`

- **Did:** `isSameLocation` moved to `src/libs/same-location.ts`; `ERROR_MESSAGE` moved to
  `src/libs/messages.ts` (used by both hooks). Student wrote `src/hooks/use-refresh-weather.ts`
  (primitives taken from `location` before the effect, `GeoResult` rebuilt inside, `ignore` + `abort`
  in cleanup, `onLoaded/onFailed` instead of `dispatch`) and 7 tests (success, units in the URL,
  human error, not loading → no request, abort on unmount, late response after unmount, `AbortError`
  after unmount). 86 tests pass; lint, format, tsc clean. Coach's mutation run: each
  `if (ignore) return;` fails exactly its own test ✓.
- **Options considered:** `isSameLocation` in the reducer file vs its own file; one error text vs a
  separate one for refresh.
- **Decision & justification:** Own file — "это правило о городах, а не о редьюсере … собьёт с толку
  того, кто станет читать код". Shared text — "погода не грузится по той же причине, что и при поиске,
  и человеку нужно то же сообщение". On `map`: "для элемента с другим id выражение `: el` в map
  возвращает тот же самый объект, без копирования, поэтому ссылка совпадает и toBe проходит".
- **Concepts explained:** —
- **TODO:** Test helpers (`jsonResponse`, `deferred`, `flush`, `spyFetch`) are now copied in several
  test files; the hook relies on stable callbacks from `App` — to be covered by an integration test.

## 2026-12-17 — `SavedLocations` and `SavedLocationItem`

- **Did:** Student wrote `SavedLocations` (hint "No saved cities yet." when empty, `<ul>` with
  `key={location.id}`) and `SavedLocationItem` (calls `useRefreshWeather`; `loading` → `<output>`,
  `success` → temperature in the item's units, `error` → `role="alert"`; Refresh disabled while
  loading; buttons labelled `Refresh <name>` / `Remove <name>`), plus 6 tests in
  `src/tests/saved-ocations.test.tsx` (using `within`). 92 tests pass; lint, format, tsc clean.
- **Options considered:** Shared test helpers vs copies; empty list hint in `SavedLocations` vs
  `App`; telling identical buttons apart (`aria-label`, `within`). Reading: MDN `aria-label`; RTL
  `within`.
- **Decision & justification:** Helpers → `src/tests/helpers.ts` in a separate commit — "дублирование
  дороже: разойдётся тот же flush". Hint in `SavedLocations` — "пустота списка — его забота, App
  остаётся тонким". `aria-label="Remove Berlin"` — "доступное имя содержит видимый текст (так требует
  правило label-in-name из WCAG)". Callback stability → integration test in step 4.
- **Concepts explained:** —
- **TODO:** Typo in the test file name; the previous step is not committed yet; two saved "Berlin"s
  (metric + imperial) give two identical "Remove Berlin" labels; what an `error` item shows of the last
  known weather; `idle` items have no UI (relevant after reload, Feature 5).

## 2026-12-17 — Saved item: unique labels, last known weather on error

- **Did:** Test file renamed to `saved-locations.test.tsx`. Button labels now include units
  (`Remove Berlin (°C)`); the temperature is shown in every status except `loading`, so an `error` item
  keeps the last known value. New test: the same city in two units → the right item is removed. 93
  tests pass; lint, format, tsc clean.
- **Options considered:** What makes the accessible name unique; error item shows only the error vs
  last known temperature + error.
- **Decision & justification:** Units in the label — "по моему же правилу дублей записи различаются
  только единицами, значит ими и стоит различать кнопки". Keep the last temperature — "человеку полезнее
  увидеть «10.0 °C» и узнать, что обновить не вышло, чем потерять данные".
- **Concepts explained:** —
- **TODO:** The units → symbol mapping now exists in `tempFormatter` and in `SavedLocationItem`;
  commit (still uncommitted since `f51edc0`); step 4 — wire the list into `App`.

## 2026-12-17 — Step 4 start: which callbacks need `useCallback`

- **Did:** Previous work committed (`1fde6e0`). Student started wiring the list: a new
  `src/hooks/use-saved-locations.ts` (`useReducer(savedReducer)`, `save/remove/refresh`,
  `markLoaded/markFailed` in `useCallback`, `isSaved` via `isSameLocation`); `App`, `ResultCard`,
  `SearchResult` and tests being edited (work in progress).
- **Options considered:** `useCallback` for all four item callbacks vs only those with a consumer that
  depends on reference stability.
- **Decision & justification:** Only `onLoaded`/`onFailed` — "они попадают в зависимости эффекта в
  useRefreshWeather … onRemove и onRefresh вызываются только из onClick: эффектов с ними нет,
  мемоизированных детей тоже".
- **Concepts explained:** —
- **TODO:** Justify extracting `useSavedLocations` (not discussed before); how it will combine with
  `useLocalStorage` (Feature 5); the two integration tests.

## 2026-12-17 — Saved list wired into `App`; integration tests

- **Did:** `App` uses `useSavedLocations()`; third section "Saved cities" with `SavedLocations`;
  `isSaved` (via `isSameLocation`) → `SearchResult` → `ResultCard`, which shows a disabled "Saved".
  Two integration tests: search in metric → switch to °F → Save → the list shows `7.4 °C` and
  `Remove Berlin (°C)`; refreshing Minsk while Berlin refreshes does not restart Berlin's request
  (exactly one extra Berlin weather call). 96 tests pass; lint, format, tsc clean. Coach's mutation:
  removing `useCallback` from `markLoaded` or `markFailed` fails the second test ✓.
- **Options considered:** —
- **Decision & justification:** Implements the earlier decisions (search-time units, stable effect
  callbacks, `isSaved` from one rule). Extracting `useSavedLocations`: reason not yet given.
- **Concepts explained:** —
- **TODO:** One-line reason for `useSavedLocations`; commit; Feature 5 plan.
