import assert from 'node:assert/strict'
import test from 'node:test'
import type { ActorIdentity } from './context'
import { getIgnoreReason, isDependabotCommandsComment, parseIdList } from './filters'

const actor: ActorIdentity = {
  id: '12345',
  nodeId: 'U_kgDOABC',
  login: 'octocat',
  type: 'User',
}

const options = {
  actor,
  ignoreBots: 'true',
  blacklist: '',
  whitelist: '',
}

test('always ignores github-actions[bot]', () => {
  assert.equal(
    getIgnoreReason({ ...options, actor: { ...actor, login: 'GitHub-Actions[bot]' } }),
    'github-actions[bot]',
  )
})

test('ignores bots by sender type only when ignore-bots is true', () => {
  const bot = { ...actor, login: 'dependabot[bot]', type: 'Bot' }
  assert.match(getIgnoreReason({ ...options, actor: bot }) ?? '', /^bot account:/)
  assert.equal(getIgnoreReason({ ...options, actor: bot, ignoreBots: 'false' }), null)
})

test('parses numeric ids and node ids across commas and newlines', () => {
  assert.deepEqual(parseIdList(' 12345, U_kgDOABC\n999 '), ['12345', 'U_kgDOABC', '999'])
})

test('blacklist matches numeric id even after a username change', () => {
  assert.match(
    getIgnoreReason({ ...options, actor: { ...actor, login: 'renamed-spammer' }, blacklist: '12345' }) ?? '',
    /^blacklisted user ID:/,
  )
  assert.match(getIgnoreReason({ ...options, blacklist: 'U_kgDOABC' }) ?? '', /^blacklisted user ID:/)
})

test('blacklist does not match a username', () => {
  assert.equal(getIgnoreReason({ ...options, blacklist: 'octocat' }), null)
})

test('only allows whitelisted ids when a whitelist is set', () => {
  assert.equal(getIgnoreReason({ ...options, whitelist: '999\nU_kgDOABC' }), null)
  assert.match(getIgnoreReason({ ...options, whitelist: '999, 1000' }) ?? '', /^non-whitelisted user ID:/)
})

test('fails closed when the actor has no id and a whitelist is set', () => {
  assert.match(
    getIgnoreReason({ ...options, actor: { ...actor, id: '', nodeId: '' }, whitelist: '12345' }) ?? '',
    /^non-whitelisted user ID:/,
  )
})

test('ignores the Dependabot commands help comment', () => {
  const body = [
    '### Dependabot commands and options',
    '',
    'You can trigger Dependabot actions by commenting on this PR:',
    '- `@dependabot rebase` will rebase this PR',
    '- `@dependabot recreate` will recreate this PR, overwriting any edits that have been made to it',
    '- `@dependabot ignore <dependency name>` will close this PR',
    '',
  ].join('\n')

  assert.equal(isDependabotCommandsComment(body), true)
})

test('ignores a Dependabot command list without the heading', () => {
  const body = [
    '@dependabot rebase will rebase this PR',
    '@dependabot recreate will recreate this PR',
  ].join('\n')

  assert.equal(isDependabotCommandsComment(body), true)
})

test('ignores a comment that only executes a Dependabot command', () => {
  assert.equal(isDependabotCommandsComment('@dependabot rebase'), true)
  assert.equal(
    isDependabotCommandsComment('  @dependabot ignore <dependency name> major version\n'),
    true,
  )
  assert.equal(isDependabotCommandsComment('@dependabot rebase\n\n@dependabot recreate'), true)
})

test('does not ignore a review comment that mentions a Dependabot command', () => {
  assert.equal(
    isDependabotCommandsComment('Can you run `@dependabot rebase` on this PR?'),
    false,
  )
  assert.equal(
    isDependabotCommandsComment('- `@dependabot rebase` will rebase this PR'),
    false,
  )
  assert.equal(
    isDependabotCommandsComment('审计评论里只提到一次 @dependabot rebase'),
    false,
  )
  assert.equal(
    isDependabotCommandsComment('@dependabot rebase\n\nAlso update the docs.'),
    false,
  )
})

test('does not ignore a normal review comment', () => {
  assert.equal(isDependabotCommandsComment('Please take a look at this change.'), false)
})
