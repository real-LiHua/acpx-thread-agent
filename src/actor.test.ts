import assert from 'node:assert/strict'
import test from 'node:test'
import { readActorFromPayload, type ActorPayload } from './actor'

const bot = {
  id: 41898282,
  node_id: 'MDM6Qm90NDE4OTgyODI=',
  login: 'github-actions[bot]',
  type: 'Bot',
}

const human = {
  id: 12345,
  node_id: 'U_kgDOABC',
  login: 'octocat',
  type: 'User',
}

test('uses the comment author instead of the PR author', () => {
  const payload: ActorPayload = { sender: bot, comment: { user: human } }

  assert.deepEqual(readActorFromPayload(payload), {
    id: '12345',
    nodeId: 'U_kgDOABC',
    login: 'octocat',
    type: 'User',
  })
})

test('uses the review author instead of the PR author', () => {
  const payload: ActorPayload = { sender: bot, review: { user: human } }

  assert.equal(readActorFromPayload(payload).login, 'octocat')
})

test('keeps a bot comment author so bot-triggered events stay filtered', () => {
  const payload: ActorPayload = { sender: human, comment: { user: bot } }

  assert.equal(readActorFromPayload(payload).login, 'github-actions[bot]')
  assert.equal(readActorFromPayload(payload).type, 'Bot')
})

test('falls back to the sender when there is no comment or review', () => {
  const payload: ActorPayload = { sender: bot }

  assert.deepEqual(readActorFromPayload(payload), {
    id: '41898282',
    nodeId: 'MDM6Qm90NDE4OTgyODI=',
    login: 'github-actions[bot]',
    type: 'Bot',
  })
})

test('falls back to the provided login when the author has no login', () => {
  const payload: ActorPayload = { comment: { user: { id: 999 } } }

  assert.equal(readActorFromPayload(payload, 'fallback-user').login, 'fallback-user')
})
