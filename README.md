# acpx-thread-agent

GitHub Action for running [`acpx`](https://github.com/openclaw/acpx) when issues/PRs are opened or commented on, then posting the agent response back to the thread.

## What it does

- Triggers from external repositories via `uses: real-LiHua/acpx-thread-agent@...`
- Supports `issues`, `issue_comment`, `pull_request`, and `pull_request_review_comment` events
- Runs `acpx <agent> exec ...` once (no persistent session)
- Builds a prompt with thread title, body, number, URL, and trigger comment context when present
- Posts the agent output back as an issue/PR comment (the agent is told not to post comments itself; a dedupe check skips the action's comment if a bot comment already appeared on the thread during the run)
- Lets the agent use `gh` for reading additional context (it runs in the checked-out repo with `GH_TOKEN`)

## Requirements

- Node.js 22+ on the runner (the action can install it via `actions/setup-node`)
- `acpx` installed (the action installs it by default)
- The selected agent CLI/runtime available and authenticated as required by that agent
- Workflow permissions allowing issue comments (`issues: write`)

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `agent` | no | `copilot` | acpx agent name. If empty, uses `AGENT` env/secret, then falls back to `copilot`. |
| `github-token` | no | `${{ github.token }}` | Token used by `gh issue comment`. |
| `acpx-version` | no | `latest` | npm version for `acpx`. |
| `prompt` | no | `''` | Custom prompt. If empty, action builds a default prompt with issue context. |
| `acpx-args` | no | `--approve-all --non-interactive-permissions fail --format quiet` | Extra args passed to `acpx` before agent name. |
| `install-node` | no | `true` | Install Node.js 22 with `actions/setup-node`. |
| `ignore-bots` | no | `true` | Ignore bot-triggered events; `github-actions[bot]` is always ignored. |
| `blacklist` | no | `''` | Comma- or newline-separated GitHub user IDs (numeric `id` or `node_id`) to ignore. |
| `whitelist` | no | `''` | Comma- or newline-separated GitHub user IDs (numeric `id` or `node_id`) allowed to trigger the action. If set, only listed IDs can trigger it. |

User IDs are used instead of usernames so that renaming an account cannot bypass the filters. Get an ID with `gh api users/<username> --jq .id` (or `.node_id`). Usernames in these inputs are ignored.

## Environment / Secrets

- `AGENT`: optional agent name override when `inputs.agent` is not set; defaults to `copilot`.
- Agent-specific credentials as needed by your chosen acpx agent. Pass them through workflow `env`/secrets.
- `GITHUB_TOKEN`/`GH_TOKEN`: provided by `github-token` input for issue commenting and `gh` CLI access.

### Agent auth/env vars

See [acpx agent docs](https://github.com/openclaw/acpx/tree/main/agents) for wiring details. Verify auth with upstream docs before CI use.

| AGENT | ENV | DOC URL |
| --- | --- | --- |
| `ante` | - | https://ante.dev/ |
| `antigravity` | `GEMINI_HOME`, `AGY_ACP_FORCE_FILE_STORAGE` | https://github.com/agentclientprotocol/registry/blob/main/antigravity-acp/agent.json |
| `claude` | `ACPX_CLAUDE_INCLUDE_USER_SETTINGS`, `CLAUDE_CODE_EXECUTABLE` (optional) | https://code.claude.com/docs/en/authentication |
| `codex` | - (upstream/adapter auth) | https://developers.openai.com/codex/cli/ |
| `copilot` | - (Copilot CLI auth/env) | https://docs.github.com/en/copilot/how-tos/set-up/install-copilot-cli |
| `cursor` | - | https://cursor.com/docs/cli/acp |
| `deepseek-harness` | `DSH_HOME` | https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/acp/acp/README.md |
| `devin` | `ACPX_DEVIN_WINDSURF_VERSION` (optional) | https://docs.devin.ai/cli/index |
| `droid` | - | https://docs.factory.ai/reference/cli-reference |
| `fast-agent` | - (fast-agent env/config) | https://fast-agent.ai/acp |
| `fx` | - (fx provider auth/config) | https://fx.sh/docs/using-fx/acp |
| `gemini` | - (Gemini CLI auth/env) | https://github.com/google-gemini/gemini-cli/blob/main/docs/get-started/authentication.md |
| `goose` | - (provider via `goose configure`) | https://block.github.io/goose/docs/guides/acp-clients/ |
| `grok-build` | - | https://docs.x.ai/build/overview |
| `iflow` | - | https://github.com/iflow-ai/iflow-cli |
| `junie` | - (JetBrains account/API key/BYOK) | https://junie.jetbrains.com/docs/parameters.html |
| `kilocode` | - | https://kilocode.ai/docs/ |
| `kimi` | - | https://github.com/MoonshotAI/kimi-cli |
| `kiro` | - | https://kiro.dev/docs/cli/ |
| `mcode` | - (`mcode login`) | https://www.npmjs.com/package/@minimax-ai/code |
| `mux` | `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `MUX_SERVER_URL`, `MUX_SERVER_AUTH_TOKEN` | https://mux.coder.com/integrations/acp |
| `octomind` | `OPENROUTER_API_KEY` (BYOK, optional) | https://github.com/muvon/octomind |
| `openclaw` | - | https://github.com/openclaw/openclaw |
| `opencode` | - (OpenCode provider auth/config) | https://opencode.ai/docs/ |
| `pi` | `PI_ACP_PI_COMMAND` (optional) | https://github.com/badlogic/pi-mono/tree/main/packages/pi-acp |
| `pool` | - (`pool login`) | https://github.com/poolsideai/pool |
| `qoder` | `QODER_PERSONAL_ACCESS_TOKEN` | https://docs.qoder.com/cli/acp |
| `qwen` | - | https://github.com/QwenLM/qwen-code |
| `trae` | - | https://docs.trae.cn/cli |
| `zeroclaw` | `ZEROCLAW_ACP_BRIDGE_TOKEN` | https://github.com/zeroclaw-labs/zeroclaw |

## Example workflow (external repository)

```yaml
name: Issue/PR Agent

on:
  issues:
    types: [opened]
  issue_comment:
    types: [created]
  pull_request:
    types: [opened]
  pull_request_review_comment:
    types: [created]

permissions:
  contents: read
  issues: write
  pull-requests: write

jobs:
  acpx:
    if: >-
      github.actor != 'github-actions[bot]' &&
      (github.event_name == 'issues' ||
       github.event_name == 'pull_request' ||
       github.event_name == 'issue_comment' ||
       github.event_name == 'pull_request_review_comment')
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: real-LiHua/acpx-thread-agent@main
        env:
          AGENT: ${{ secrets.AGENT }}
          # Add agent-specific secrets here, e.g.:
          # OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
        with:
          github-token: ${{ github.token }}
          # agent: codex
          # acpx-args: '--approve-all --non-interactive-permissions fail --format quiet'
```

## Default prompt

When `prompt` is not provided, the action builds a structured Markdown prompt with:

- **Context**: repository, event, thread number/title, and URL
- **Thread body**: issue/PR body (or `(no body)`)
- **Trigger comment**: comment URL/body when the event came from a comment or review
- **Instructions**: use `gh`/repo context as needed but never create comments yourself (the action posts the final message); if code changes are needed, work on a new branch and open a PR (never commit/push directly to main/master/default branch); be accurate and specific, avoid fabrication, and return the complete answer as GitHub-flavored Markdown suitable for posting directly as a thread comment; when the response is not Markdown, links must be followed by a space separating them from other content

You can override the full prompt with `inputs.prompt`.

## Development

The action logic is written in TypeScript under `src/` and bundled into `dist/index.cjs` with [esbuild](https://esbuild.github.io/). The composite `action.yml` handles Node.js/acpx installation and executes the bundle.

Dependencies are managed with [pnpm](https://pnpm.io/):

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build   # regenerates dist/ after changing src/
```

Commit the regenerated `dist/` files with source changes; GitHub Actions runs the checked-in bundle directly. When `package.json` or `pnpm-lock.yaml` changes on `main`, `.github/workflows/build-dist.yml` rebuilds the bundle and commits `dist/index.cjs` automatically.

## Notes

- This action supports issue and pull request thread events (`issues`, `issue_comment`, `pull_request`, `pull_request_review_comment`). It fails fast if thread payload fields are missing.
- Bot-triggered events are ignored by default (`ignore-bots: true`), and `github-actions[bot]` is always ignored to prevent loops. Use `blacklist` to ignore specific user IDs and `whitelist` to allow only specific user IDs (comma- or newline-separated numeric `id` or `node_id`). If `whitelist` is set, events from actors without a matching ID are ignored.
- When a comment or review triggers the action, the actor filters check that comment/review author, not the author of the issue or pull request. A review comment from a human on a PR opened by `github-actions[bot]` therefore still runs the agent, while comments authored by `github-actions[bot]` itself are still ignored.
- Dependabot's "Dependabot commands and options" help comment and comments that only execute a Dependabot command (for example `@dependabot rebase`) are always ignored, even when `ignore-bots` is disabled.
- To avoid two similar replies, the default prompt tells the agent not to create comments via `gh`/API, and the action skips posting if a bot comment was added to the thread while acpx was running. If you use a custom `prompt`, keep the same instruction or the dedupe check is the only guard.
- `acpx` agent adapters may require separate installation/auth. See [acpx install docs](https://github.com/openclaw/acpx/blob/main/docs/install.md) and agent-specific docs.
