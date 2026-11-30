import assert from 'node:assert/strict'
import test from 'node:test'
import { getIgnoreReason, parseUserList } from './filters'

const options = {
  actor: 'octocat',
  actorType: 'User',
  ignoreBots: 'true',
  blacklist: '',
  whitelist: '',
}

test('always ignores github-actions[bot]', () => {
  assert.equal(
    getIgnoreReason({ ...options, actor: 'GitHub-Actions[bot]' }),
    'github-actions[bot]',
  )
})

test('ignores bots only when ignore-bots is true', () => {
  const bot = { ...options, actor: 'dependabot[bot]', actorType: 'Bot' }
  assert.equal(getIgnoreReason(bot), 'bot account: dependabot[bot]')
  assert.equal(getIgnoreReason({ ...bot, ignoreBots: 'false' }), null)
})

test('matches blacklist case-insensitively across commas and newlines', () => {
  assert.deepEqual(parseUserList(' Alice, bob\nCAROL '), ['alice', 'bob', 'carol'])
  assert.equal(
    getIgnoreReason({ ...options, actor: 'OCTOCAT', blacklist: 'alice,\nOctoCat' }),
    'blacklisted user: OCTOCAT',
  )
})

test('only allows whitelisted users when a whitelist is set', () => {
  assert.equal(
    getIgnoreReason({ ...options, whitelist: 'alice\nOctoCat' }),
    null,
  )
  assert.equal(
    getIgnoreReason({ ...options, whitelist: 'alice, bob' }),
    'non-whitelisted user: octocat',
  )
})
