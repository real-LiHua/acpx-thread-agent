import * as core from '@actions/core'
import { removePromptFile, runAcpx, writePromptFile } from './acpx'
import { splitCommandArgs } from './args'
import { hasBotCommentSince, postComment } from './comment'
import { readActor, readThreadEvent } from './context'
import { getIgnoreReason, isDependabotCommandsComment } from './filters'
import { getActionInput } from './inputs'
import { buildDefaultPrompt } from './prompt'

const DEFAULT_ACPX_ARGS = '--approve-all --non-interactive-permissions fail --format quiet'

class AcpxError extends Error {
  constructor(readonly exitCode: number) {
    super(`acpx failed with exit code ${exitCode}`)
  }
}

async function run(): Promise<void> {
  const ignoreReason = getIgnoreReason({
    actor: readActor(),
    ignoreBots: getActionInput('ignore-bots') || 'true',
    blacklist: getActionInput('blacklist'),
    whitelist: getActionInput('whitelist'),
  })

  if (ignoreReason) {
    core.info(`Ignoring event from ${ignoreReason}.`)
    return
  }

  const event = readThreadEvent()

  if (isDependabotCommandsComment(event.commentBody)) {
    core.info(`Ignoring Dependabot commands comment on #${event.issueNumber}.`)
    return
  }

  const agent = getActionInput('agent') || process.env.AGENT || 'copilot'
  const customPrompt = getActionInput('prompt', { trimWhitespace: false })
  const extraArgs = splitCommandArgs(getActionInput('acpx-args') || DEFAULT_ACPX_ARGS)
  const token = getActionInput('github-token') || process.env.GITHUB_TOKEN || ''

  const hasCustomPrompt = Boolean(customPrompt.trim())
  let promptFile: string | undefined
  try {
    if (!hasCustomPrompt) {
      promptFile = await writePromptFile(buildDefaultPrompt(event))
    }

    core.info(`Running acpx with agent "${agent}".`)
    const acpxStartedAt = new Date()
    const result = await runAcpx(agent, extraArgs, hasCustomPrompt ? customPrompt : '', promptFile)
    const output = /\S/.test(result.output)
      ? result.output
      : '_acpx completed but returned no output._'

    if (result.exitCode !== 0) {
      const body = [
        `acpx failed with exit code ${result.exitCode}.`,
        '',
        '```text',
        result.output,
        '```',
        '',
      ].join('\n')
      await postComment(token, event.repository, event.issueNumber, body)
      throw new AcpxError(result.exitCode)
    }

    if (await hasBotCommentSince(token, event.repository, event.issueNumber, acpxStartedAt)) {
      core.info(`Agent already commented on #${event.issueNumber}; skipping duplicate response.`)
      return
    }

    await postComment(token, event.repository, event.issueNumber, output)
    core.info(`Posted acpx response to #${event.issueNumber}.`)
  } finally {
    if (promptFile) {
      await removePromptFile(promptFile)
    }
  }
}

void run().catch((error: unknown) => {
  core.setFailed(error instanceof Error ? error.message : String(error))
  if (error instanceof AcpxError) {
    process.exitCode = error.exitCode
  }
})
