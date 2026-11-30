import type { ActorIdentity } from './context'

export interface ActorFilterOptions {
  actor: ActorIdentity
  ignoreBots: string
  blacklist: string
  whitelist: string
}

/** Splits a comma- and/or newline-separated list of GitHub user IDs. */
export function parseIdList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((id) => id.trim())
    .filter(Boolean)
}

function matchesAnyId(actor: ActorIdentity, ids: string[]): string | undefined {
  return [actor.id, actor.nodeId].find((id) => id !== '' && ids.includes(id))
}

function describe(actor: ActorIdentity): string {
  return actor.id ? `${actor.login} (id: ${actor.id})` : actor.login
}

/**
 * Returns a human-readable reason when the event should be skipped,
 * or `null` when the actor is allowed to trigger the action.
 */
export function getIgnoreReason({
  actor,
  ignoreBots,
  blacklist,
  whitelist,
}: ActorFilterOptions): string | null {
  if (actor.login.toLowerCase() === 'github-actions[bot]') {
    return 'github-actions[bot]'
  }
  if (ignoreBots === 'true' && actor.type.toLowerCase() === 'bot') {
    return `bot account: ${describe(actor)}`
  }

  const blockedId = matchesAnyId(actor, parseIdList(blacklist))
  if (blockedId) {
    return `blacklisted user ID: ${describe(actor)}`
  }

  const allowedIds = parseIdList(whitelist)
  if (allowedIds.length > 0 && !matchesAnyId(actor, allowedIds)) {
    return `non-whitelisted user ID: ${describe(actor)}`
  }

  return null
}
