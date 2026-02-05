# GitHub Repo Setup & Initial Commit

Use this as a checklist for your first push to [Severus-Lab-LLC/Severus-Nexus](https://github.com/Severus-Lab-LLC/Severus-Nexus).

---

## 1. Initial commit (local)

From the project root:

```bash
# If you haven't initialized git yet
git init

# Add the remote (repo is empty)
git remote add origin https://github.com/Severus-Lab-LLC/Severus-Nexus.git

# Stage everything (respects .gitignore)
git add .

# First commit
git commit -m "chore: initial commit - Severus Nexus v1.0.0"
```

Optional: create and push the default branch:

```bash
git branch -M main
git push -u origin main
```

---

## 2. GitHub repository settings (on GitHub.com)

After the first push, finish setting up the repo:

| Where | What to do |
|-------|------------|
| **About** (right sidebar) | Click the gear icon and set: **Description** (e.g. `Unified API gateway – OpenAPI, config-driven, and generic providers. Methods generated at runtime.`), **Website** (optional, e.g. npm package URL after publish), **Topics** (e.g. `api`, `gateway`, `openapi`, `typescript`, `rest`, `integration`). |
| **Settings → General** | Set default branch to `main` if it isn’t already. |
| **Releases** | After first push, create a release: **Releases → Create a new release**, tag `v1.0.0`, title “v1.0.0 – Initial release”, paste from CHANGELOG.md. |

---

## 3. Optional: improve discoverability

- **README badges** (add at the top of `README.md` if you like):
  - npm: `![npm](https://img.shields.io/npm/v/severus-nexus)`
  - License: `![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)`
- **Branch protection** (Settings → Branches): add a rule for `main` (e.g. require PR reviews, status checks) once you use CI.
- **Issue / PR templates**: later you can add `.github/ISSUE_TEMPLATE` and `.github/PULL_REQUEST_TEMPLATE.md`.

---

## 4. What’s already configured for this repo

- **package.json**: `repository`, `bugs`, and `homepage` point to `Severus-Lab-LLC/Severus-Nexus`.
- **.gitignore**: Ignores `node_modules`, `dist`, `.env`, `.api-gateway-registry.json`, `*.tgz`, and other local/dev artifacts; **package-lock.json is committed** for reproducible installs.
- **.gitattributes**: Normalizes line endings (LF) for consistent diffs across platforms.

You’re ready for the initial commit and first push to GitHub.
