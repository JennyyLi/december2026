# december2026 Constitution

## Core Principles

### I. Spec-Driven Development

Every feature MUST start as a written spec under `specs/<feature>/` (via `/speckit-specify`)
before any code is written. Specs describe user value and acceptance criteria, not implementation.
Plans and tasks MUST trace back to a spec requirement; work that traces to nothing is out of scope.

Rationale: AI-assisted ("vibe") coding is fast, so the spec is what keeps the output aligned
with what was actually wanted.

### II. Small, Shippable Increments

Work MUST be split into independently testable user stories, ordered by priority, so the
highest-priority story alone is a usable result. Each change set (commit or pull request) MUST
cover one coherent piece of work and leave the project in a working state.

Rationale: small steps are easy to review, easy to revert and keep momentum visible.

### III. Tests Prove Behaviour

Each acceptance criterion in a spec MUST be covered by at least one automated test before the
story is called done. Bug fixes MUST add a test that fails without the fix. Tests MUST pass
before a change is merged into `main`.

Rationale: generated code looks plausible; tests are what show it actually works.

### IV. Simplicity First (YAGNI)

Choose the simplest design that meets the current spec. New dependencies, services, layers or
abstractions MUST be justified in the plan's Complexity Tracking section. Prefer the platform's
standard library and widely used, maintained tools.

Rationale: a small codebase stays understandable to both humans and AI assistants.

### V. Security and Secrets Hygiene

Secrets, tokens and personal data MUST NOT be committed to the repository; use environment
variables or a secrets manager, and keep an example env file with placeholder values only.
All external input MUST be validated at the boundary. Dependencies with known critical
vulnerabilities MUST be upgraded or replaced before release.

Rationale: a public or shared repo leaks anything committed to it, permanently.

## Technical Constraints

- The tech stack is chosen per feature in `/speckit-plan` and recorded in the plan; once chosen
  for the project, changing it requires a plan-level justification.
- The project MUST run locally from a clean checkout by following the README (one documented
  setup command and one run command where practical).
- Code MUST pass the formatter and linter configured for its language before merge.
- User-facing errors MUST be clear and actionable; internal errors MUST be logged with enough
  context to debug.

## Development Workflow

- Follow the Spec Kit order: constitution, specify, clarify (as needed), plan, tasks, analyze
  (recommended), implement, converge.
- All changes reach `main` through a pull request from a feature branch; no direct pushes to
  `main` except initial repository setup.
- Every pull request MUST state which spec and tasks it implements and confirm tests pass.
- `/speckit-analyze` findings of CRITICAL severity MUST be resolved before `/speckit-implement`.

## Governance

This constitution supersedes other practices in the repository. Every plan's Constitution Check
and every pull request review MUST verify compliance; any deviation MUST be recorded and justified
in the plan's Complexity Tracking section.

Amendments are made with `/speckit-constitution`, through a pull request that explains the change.
Versioning follows semantic versioning: MAJOR for removing or redefining a principle, MINOR for
adding a principle or section or materially expanding guidance, PATCH for clarifications and
wording. Use `README.md` for day-to-day development guidance.

**Version**: 1.0.0 | **Ratified**: 2026-12-10 | **Last Amended**: 2026-12-10
