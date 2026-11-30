import assert from 'node:assert/strict'
import test from 'node:test'
import { splitCommandArgs } from './args'

test('splits whitespace-separated arguments', () => {
  assert.deepEqual(
    splitCommandArgs('--approve-all --non-interactive-permissions fail --format quiet'),
    ['--approve-all', '--non-interactive-permissions', 'fail', '--format', 'quiet'],
  )
})

test('keeps quoted values as a single argument', () => {
  assert.deepEqual(splitCommandArgs(`--flag "hello world" --other 'a b'`), [
    '--flag',
    'hello world',
    '--other',
    'a b',
  ])
})

test('supports escaped characters', () => {
  assert.deepEqual(splitCommandArgs('hello\\ world'), ['hello world'])
})

test('returns no arguments for empty input', () => {
  assert.deepEqual(splitCommandArgs('   '), [])
})
