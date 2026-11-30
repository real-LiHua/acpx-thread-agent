import { context } from '@actions/github'

export interface ThreadEvent {
  issueNumber: number
  issueTitle: string
  issueBody: string
  issueUrl: string
  commentBody: string
  commentUrl: string
  isPullRequest: boolean
  eventName: string
  eventAction: string
  repository: string
}

interface PayloadThread {
  number?: number | string
  title?: string
  body?: string | null
  html_url?: string
  pull_request?: unknown
}

interface PayloadComment {
  body?: string | null
  html_url?: string
}

interface EventPayload {
  issue?: PayloadThread
  pull_request?: PayloadThread
  comment?: PayloadComment
  review?: PayloadComment
  repository?: { full_name?: string }
  action?: string
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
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

/** Reads the actor identity from the event payload. */
export function readActor(): ActorIdentity {
  const sender = (context.payload as {
    sender?: { id?: number | string; node_id?: string; login?: string; type?: string }
  }).sender

  return {
    id: sender?.id === undefined || sender.id === null ? '' : String(sender.id),
    nodeId: asString(sender?.node_id),
    login: process.env.GITHUB_ACTOR || asString(sender?.login),
    type: asString(sender?.type),
  }
}

/** Reads the thread information from the GitHub event payload. */
export function readThreadEvent(): ThreadEvent {
  const payload = context.payload as EventPayload
  const thread = payload.issue ?? payload.pull_request
  const rawNumber = thread?.number
  const issueNumber = typeof rawNumber === 'string' ? Number(rawNumber) : rawNumber
  const issueUrl = asString(thread?.html_url)

  if (!issueNumber || !Number.isFinite(issueNumber) || !issueUrl) {
    throw new Error('This action requires an issue or pull request event payload.')
  }

  const comment = payload.comment ?? payload.review

  return {
    issueNumber,
    issueTitle: asString(thread?.title),
    issueBody: asString(thread?.body),
    issueUrl,
    commentBody: asString(comment?.body),
    commentUrl: asString(comment?.html_url),
    isPullRequest: Boolean(payload.issue?.pull_request ?? payload.pull_request),
    eventName: context.eventName,
    eventAction: asString(payload.action),
    repository:
      asString(payload.repository?.full_name) || process.env.GITHUB_REPOSITORY || '',
  }
}
