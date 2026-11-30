interface CommentAuthor {
  login?: string | null
  type?: string | null
}

interface ThreadComment {
  created_at?: string | null
  user?: CommentAuthor | null
}

/**
 * Returns true when a bot comment was created on the thread after `sinceMs`.
 * Kept separate from the API client so the rule can be tested in isolation.
 */
export function isRecentBotComment(comment: ThreadComment, sinceMs: number): boolean {
  const createdAt = comment.created_at ? Date.parse(comment.created_at) : NaN
  if (!Number.isFinite(createdAt) || createdAt < sinceMs) {
    return false
  }

  const login = comment.user?.login
  return (
    comment.user?.type === 'Bot' ||
    (typeof login === 'string' && login.toLowerCase().endsWith('[bot]'))
  )
}
