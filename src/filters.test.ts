import assert from 'node:assert/strict'
import test from 'node:test'
import type { ActorIdentity } from './context'
import { getIgnoreReason, parseIdList } from './filters'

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
