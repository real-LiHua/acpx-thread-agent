export interface ActorFilterOptions {
  actor: string
  actorType: string
  ignoreBots: string
  blacklist: string
  whitelist: string
}

/** Splits a comma- and/or newline-separated list of usernames. */
export function parseUserList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((user) => user.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Returns a human-readable reason when the event should be skipped,
 * or `null` when the actor is allowed to trigger the action.
 */
export function getIgnoreReason({
  actor,
  actorType,
  ignoreBots,
  blacklist,
  whitelist,
}: ActorFilterOptions): string | null {
  const normalizedActor = actor.toLowerCase()

  if (normalizedActor === 'github-actions[bot]') {
    return 'github-actions[bot]'
  }
  if (ignoreBots === 'true' && actorType.toLowerCase() === 'bot') {
    return `bot account: ${actor}`
  }
  if (parseUserList(blacklist).includes(normalizedActor)) {
    return `blacklisted user: ${actor}`
  }
  const allowedUsers = parseUserList(whitelist)
  if (allowedUsers.length > 0 && !allowedUsers.includes(normalizedActor)) {
    return `non-whitelisted user: ${actor}`
  }
  return null
}
