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
