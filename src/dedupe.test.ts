import assert from 'node:assert/strict'
import test from 'node:test'
import { isRecentBotComment } from './dedupe'

const since = Date.parse('2026-11-30T00:00:00.000Z')

test('detects a bot comment created after acpx started', () => {
  assert.equal(
    isRecentBotComment(
      {
        created_at: '2026-11-30T00:01:00.000Z',
        user: { login: 'github-actions[bot]', type: 'Bot' },
      },
      since,
    ),
    true,
  )
})

test('ignores bot comments created before acpx started', () => {
  assert.equal(
    isRecentBotComment(
      {
        created_at: '2026-11-29T23:59:00.000Z',
        user: { login: 'github-actions[bot]', type: 'Bot' },
      },
      since,
    ),
    false,
  )
})

test('ignores human comments created during the run', () => {
  assert.equal(
    isRecentBotComment(
      {
        created_at: '2026-11-30T00:01:00.000Z',
        user: { login: 'octocat', type: 'User' },
      },
      since,
    ),
    false,
  )
})

test('recognizes a bot login when the user type is missing', () => {
  assert.equal(
    isRecentBotComment(
      {
        created_at: '2026-11-30T00:01:00.000Z',
        user: { login: 'copilot[bot]' },
      },
      since,
    ),
    true,
  )
})

test('ignores comments without a valid timestamp', () => {
  assert.equal(
    isRecentBotComment(
      {
        created_at: null,
        user: { login: 'github-actions[bot]', type: 'Bot' },
      },
      since,
    ),
    false,
  )
})
