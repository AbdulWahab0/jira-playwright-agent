# 🤖 Jira Playwright Agent

> An AI-powered QA automation agent that reads Jira tickets, generates Playwright tests, runs them, and reports results back — all automatically.

---

## 📌 Project Overview

This project is an **intelligent QA automation pipeline** built on top of [Claude Code](https://claude.ai/claude-code). It connects to your Jira board, reads tickets in the **"To Do"** column, generates type-safe **Playwright TypeScript** tests based on the ticket description and acceptance criteria, executes them against a live web application, and closes the loop by updating Jira with the results.

The goal: **zero manual test writing** for well-described Jira stories.

### 🛠️ Tech Stack

| Tool | Purpose |
|---|---|
| [Playwright](https://playwright.dev) | Browser automation & test runner |
| [TypeScript](https://www.typescriptlang.org) | Type-safe test authoring |
| [Axios](https://axios-http.com) | Jira REST API v3 HTTP client |
| [dotenv](https://github.com/motdotla/dotenv) | Environment variable management |
| [Claude Code](https://claude.ai/claude-code) | AI agent that drives the workflow |
| [Node.js](https://nodejs.org) | Runtime environment |

---

## ✅ Prerequisites

Before getting started, make sure you have the following installed and configured:

- **Node.js** `>= 18.x` — [Download](https://nodejs.org)
- **npm** `>= 9.x` — comes with Node.js
- A **Jira Cloud** account with a project and an [API token](https://id.atlassian.com/manage-profile/security/api-tokens)
- **Playwright** browsers installed (handled by setup)
- **Claude Code** CLI — [Install guide](https://claude.ai/claude-code)

---

## 📁 Project Structure

```
jira-playwright-agent/
│
├── src/
│   └── jira.ts                  # Jira REST API v3 client
│                                #   getTodoTasks()     — fetch "To Do" issues
│                                #   getTaskDescription() — extract plain text from ADF
│                                #   moveTask()         — transition issue status
│                                #   updateDescription() — append text to description
│
├── tests/
│   └── generated/               # Auto-generated Playwright specs land here
│       └── KAN_1.spec.ts        # Example: generated test for ticket KAN-1
│
├── .env                         # Local credentials (never committed)
├── .gitignore                   # Ignores .env, node_modules, reports
├── CLAUDE.md                    # Agent instructions for Claude Code
├── playwright.config.ts         # Playwright configuration (base URL, reporters, browser)
├── tsconfig.json                # TypeScript compiler options
├── package.json                 # npm dependencies and scripts
└── README.md                    # This file
```

---

## 🚀 Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/your-username/jira-playwright-agent.git
cd jira-playwright-agent
```

### 2. Install dependencies

```bash
npm install
```

### 3. Install Playwright browsers

```bash
npx playwright install chromium
```

### 4. Set up your `.env` file

Copy the example file and fill in your credentials:

```bash
cp .env.example .env
```

Then open `.env` and populate all values (see [Environment Variables](#-environment-variables) below).

### 5. Configure `playwright.config.ts`

The config is pre-set for [https://codemify.com](https://codemify.com). To target a different application, update the `baseURL`:

```ts
use: {
  baseURL: 'https://your-app.com',
},
```

### 6. Connect to Jira API

1. Log in to [Atlassian](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Create a new API token
3. Add your Jira base URL, email, and token to `.env`
4. Set your project key (e.g. `KAN`)

Verify the connection by running:

```bash
npx ts-node src/_fetch.ts
```

---

## 🔐 Environment Variables

Create a `.env` file in the project root with the following variables:

```env
# Target web application base URL (used by Playwright)
BASE_URL=https://your-app.com

# Jira Cloud connection
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=your-jira-api-token
JIRA_PROJECT_KEY=KAN

# Auth credentials for the web application under test
USERNAME=your-username
PASSWORD=your-password

# Claude / Anthropic API (required for the AI agent)
ANTHROPIC_API_KEY=your-anthropic-api-key
```

> **Never commit your `.env` file.** It is listed in `.gitignore` by default.

---

## 🧪 How to Run Tests

### Run all generated tests

```bash
npx playwright test
```

### Run a single test file

```bash
npx playwright test tests/generated/KAN_1.spec.ts
```

### Run in headed mode (see the browser)

```bash
npx playwright test --headed
```

### Run in UI mode (interactive test explorer)

```bash
npx playwright test --ui
```

### View the HTML report after a run

```bash
npx playwright show-report
```

### Type-check without compiling

```bash
npx tsc --noEmit
```

---

## 🧠 How the QA Agent Works

The agent follows a deterministic, end-to-end workflow for each Jira ticket:

```
Jira "To Do"
     │
     ▼
1. Fetch ticket via Jira REST API
     │   getTodoTasks(projectKey)
     │   getTaskDescription(issueKey)
     ▼
2. Parse description & acceptance criteria
     │   Understands test steps and expected outcomes
     ▼
3. Move ticket → "In Progress"
     │   moveTask(issueKey, 'In Progress')
     ▼
4. Inspect the live site for real selectors
     │   Uses Playwright to hover/click and discover
     │   role-based selectors (getByRole, getByText, etc.)
     ▼
5. Generate Playwright TypeScript test
     │   Written to tests/generated/<ISSUE_KEY>.spec.ts
     │   Each step wrapped in test.step()
     │   Each acceptance criterion is an expect() assertion
     ▼
6. Run the test
     │   npx playwright test tests/generated/<ISSUE_KEY>.spec.ts
     ▼
7. If test passes →
     │   updateDescription(issueKey, '✅ Automation test created: <filename>')
     │   moveTask(issueKey, 'Done')
     ▼
Jira "Done" ✅
```

**Test writing rules enforced by the agent:**
- Always uses role-based selectors: `getByRole`, `getByText`, `getByLabel`, `getByPlaceholder`
- Never uses XPath
- Never hardcodes credentials in test files
- Verifies selectors against the live site before writing
- Fixes failing tests before updating Jira

---

## 📋 CLAUDE.md

`CLAUDE.md` is a special instruction file read by **Claude Code** at the start of every session. It defines the agent's persona, workflow, and constraints for this project.

For this project, `CLAUDE.md` instructs Claude to:

- Act as a **QA Automation Engineer**
- Follow the full ticket-to-test workflow described above
- Use only role-based Playwright selectors
- Never overwrite existing Jira description content
- Only mark a ticket "Done" after the test passes

To trigger the agent for a specific ticket, simply run:

```
pick up KAN-3
```

Claude Code will read `CLAUDE.md`, understand the workflow, and execute all steps automatically.

---

## ⚙️ CI/CD

This project is designed to integrate with **GitHub Actions**. Add the following workflow to `.github/workflows/playwright.yml` to run tests on every push:

```yaml
name: Playwright Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install chromium --with-deps

      - name: Run Playwright tests
        run: npx playwright test
        env:
          BASE_URL: ${{ secrets.BASE_URL }}
          JIRA_BASE_URL: ${{ secrets.JIRA_BASE_URL }}
          JIRA_EMAIL: ${{ secrets.JIRA_EMAIL }}
          JIRA_API_TOKEN: ${{ secrets.JIRA_API_TOKEN }}
          JIRA_PROJECT_KEY: ${{ secrets.JIRA_PROJECT_KEY }}

      - name: Upload HTML report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

> Add all secrets under **Settings → Secrets and variables → Actions** in your GitHub repository.

---

## 🤝 Contributing

Contributions are welcome! To get started:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes and ensure tests pass: `npx playwright test`
4. Commit with a clear message: `git commit -m "feat: add support for X"`
5. Open a Pull Request with a description of what changed and why

**Guidelines:**
- Follow the existing code style (TypeScript strict mode)
- Do not commit `.env` or any credentials
- Keep generated test files in `tests/generated/`
- Document any new `src/` utilities

---

## 📄 License

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

Built with ❤️ using [Claude Code](https://claude.ai/claude-code) · [Playwright](https://playwright.dev) · [Jira REST API v3](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)

</div>
