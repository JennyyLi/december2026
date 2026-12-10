# december2026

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
