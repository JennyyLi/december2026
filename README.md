# december2026

Home of **Daily Journal** (see below), built with spec-driven development.

This repo is set up for spec-driven development with [GitHub Spec Kit](https://github.com/github/spec-kit) (v1.5.0, Claude Code integration).

## Using it in Claude Code

Open the repo in Claude Code and run the skills in order:

1. `/speckit-constitution`: set the project's principles (writes `.specify/memory/constitution.md`)
2. `/speckit-specify <what you want to build>`: write the feature spec
3. `/speckit-clarify` (optional): resolve open questions in the spec
4. `/speckit-plan <tech stack and constraints>`: write the implementation plan
5. `/speckit-checklist` (optional): quality checklist for the requirements
6. `/speckit-tasks`: break the plan into tasks
7. `/speckit-analyze` (optional): cross-check spec, plan and tasks
8. `/speckit-implement`: build it
9. `/speckit-converge`: compare the code to the spec and add any remaining work as tasks

Specs, plans and tasks are written under `specs/<feature>/`.

## Layout

- `.claude/skills/speckit-*`: the Spec Kit skills for Claude Code
- `.specify/`: templates, helper scripts, workflow and the project constitution

## Upgrading Spec Kit

```sh
uvx --from git+https://github.com/github/spec-kit.git@<tag> specify init --here --force --integration claude --script sh
```

## Daily Journal

A customisable daily journal website. Each person signs in with Google or an emailed link, designs their own
daily page (yes/no goals, single choice, multiple choice and free-text questions), and fills it in each day.
Everything can be changed at any time without losing past answers.

- Spec, plan and tasks: [`specs/001-customisable-journal/`](specs/001-customisable-journal/)
- Website: [`web/`](web/) (React + TypeScript + Vite)
- Database, sign-in and server function: [`supabase/`](supabase/)
- Going live on free tiers: [`docs/deploy.md`](docs/deploy.md)

### Try it in 1 minute (preview mode)

```bash
npm install --prefix web
npm run dev --prefix web
```

Open http://localhost:5173. With no Supabase settings the site runs in **preview mode**: no sign-in, and the
journal is kept only in that browser.

### Run with real accounts locally

Needs Docker.

```bash
npx supabase start                  # local database, sign-in and email inbox
npx supabase functions serve        # in a second terminal: the delete-account function
cp web/.env.example web/.env.local  # set VITE_SUPABASE_URL=http://127.0.0.1:54321 and the ANON_KEY from `npx supabase status`
npm run dev --prefix web
```

Sign in with the email-link option and open the link from the local inbox at http://127.0.0.1:54324.

### Tests

```bash
npm test --prefix web              # unit and component tests
npm run lint --prefix web
npx supabase test db               # privacy (row-level security) tests
# with the local stack running, using keys from `npx supabase status -o env`:
SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration --prefix web
SUPABASE_ANON_KEY=... npm run test:e2e --prefix web   # browser tests (preview + real sign-in)
```
