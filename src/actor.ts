export interface PayloadAuthor {
  id?: number | string
  node_id?: string
  login?: string
  type?: string
}

/** The parts of an event payload needed to identify the triggering actor. */
export interface ActorPayload {
  comment?: { user?: PayloadAuthor | null }
  review?: { user?: PayloadAuthor | null }
  sender?: PayloadAuthor
}

export interface ActorIdentity {
  /** GitHub numeric user id (stable across renames). */
  id: string
  /** GitHub GraphQL node id, accepted as an alternative to the numeric id. */
  nodeId: string
  /** Login name, used only for log messages and the github-actions[bot] guard. */
  login: string
  type: string
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * Reads the actor identity from an event payload.
 *
 * Comment/review events carry the author of the triggering comment or review,
 * while `sender` (and `github.actor`) can point at the author of the issue or
 * pull request the comment was posted on. Prefer the comment/review author so
 * a human reviewing a bot-authored PR is not filtered out as a bot event.
 */
export function readActorFromPayload(
  payload: ActorPayload,
  fallbackLogin = '',
): ActorIdentity {
  const author = payload.comment?.user ?? payload.review?.user ?? payload.sender

  return {
    id: author?.id === undefined || author?.id === null ? '' : String(author.id),
    nodeId: asString(author?.node_id),
    login: asString(author?.login) || fallbackLogin,
    type: asString(author?.type),
  }
}
