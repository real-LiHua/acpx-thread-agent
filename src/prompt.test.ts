import assert from 'node:assert/strict'
import test from 'node:test'
import type { ThreadEvent } from './context'
import { buildDefaultPrompt } from './prompt'

const issue: ThreadEvent = {
  issueNumber: 42,
  issueTitle: 'Fix the bug',
  issueBody: 'Something is broken',
  issueUrl: 'https://github.com/o/r/issues/42',
  commentBody: '',
  commentUrl: '',
  isPullRequest: false,
  eventName: 'issues',
  eventAction: 'opened',
  repository: 'o/r',
}

test('builds a prompt with issue context and instructions', () => {
  const prompt = buildDefaultPrompt(issue)
  assert.match(prompt, /GitHub issue event/)
  assert.match(prompt, /- Event: issues\.opened/)
  assert.match(prompt, /- Issue: #42 — Fix the bug/)
  assert.match(prompt, /## Issue body\nSomething is broken/)
  assert.match(prompt, /## Instructions/)
  assert.match(prompt, /If the response is not Markdown, every link must be followed by a space/)
  assert.doesNotMatch(prompt, /Trigger comment/)
})

test('includes the trigger comment and pulls out the body fallback', () => {
  const prompt = buildDefaultPrompt({
    ...issue,
    issueBody: '',
    commentBody: 'Please fix this',
    commentUrl: 'https://github.com/o/r/issues/42#issuecomment-1',
    isPullRequest: true,
  })
  assert.match(prompt, /GitHub pull request event/)
  assert.match(prompt, /## Pull request body\n\(no body\)/)
  assert.match(prompt, /## Trigger comment/)
  assert.match(prompt, /### Comment body\nPlease fix this/)
})
