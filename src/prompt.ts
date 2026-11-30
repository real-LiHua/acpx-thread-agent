import type { ThreadEvent } from './context'

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** Builds the default Markdown prompt sent to the agent. */
export function buildDefaultPrompt(event: ThreadEvent): string {
  const threadKind = event.isPullRequest ? 'pull request' : 'issue'
  const Kind = capitalize(threadKind)
  const eventName = `${event.eventName}${event.eventAction ? `.${event.eventAction}` : ''}`
  const lines = [
    `You are an AI assistant responding to a GitHub ${threadKind} event.`,
    '',
    '## Context',
    `- Repository: ${event.repository}`,
    `- Event: ${eventName}`,
    `- ${Kind}: #${event.issueNumber} — ${event.issueTitle}`,
    `- URL: ${event.issueUrl}`,
    '',
    `## ${Kind} body`,
    event.issueBody || '(no body)',
  ]

  if (event.commentBody) {
    lines.push(
      '',
      '## Trigger comment',
      `- URL: ${event.commentUrl || '(not provided)'}`,
      '',
      '### Comment body',
      event.commentBody,
    )
  }

  lines.push(
    '',
    '## Instructions',
    '- You are running in the checked-out repository. The `gh` CLI is available and authenticated for reading context.',
    '- Do NOT post a comment on the issue/PR yourself: no `gh issue comment`, `gh pr comment`, or `gh api` requests that create comments. The action posts your final message for you.',
    `- Read the ${threadKind} and any trigger comment carefully, then determine the requested action or question.`,
    '- Gather additional context when useful: inspect repository files, or use `gh issue view`, `gh pr view`, `gh pr diff`, `gh api`, etc.',
    '- If code changes are needed, create a new branch from the appropriate base branch, commit changes there, and open a pull request (for example with `gh pr create`). Never commit or push directly to `main`, `master`, or the repository default branch.',
    '- Be accurate and specific. Do not fabricate details; if information is missing, state assumptions or ask concise clarifying questions.',
    '- For bug reports, focus on likely cause, reproduction clues, and concrete next steps.',
    '- For questions or requests, provide a clear, actionable answer.',
    '- For PR feedback, address the requested point directly and reference files, lines, or commands when relevant.',
    `- Write the response as GitHub-flavored Markdown suitable for posting directly as a ${threadKind} comment.`,
    '- Your final message must contain the complete answer, not just a note that you posted the answer elsewhere.',
    '- If the response is not Markdown, every link must be followed by a space that separates it from any other content (such as punctuation or adjacent text).',
    '- Be helpful and concise; avoid unnecessary filler.',
  )

  return lines.join('\n')
}
