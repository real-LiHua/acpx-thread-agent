import { context } from '@actions/github'
import { readActorFromPayload, type ActorIdentity, type PayloadAuthor } from './actor'

export type { ActorIdentity } from './actor'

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
  user?: PayloadAuthor | null
}

export interface EventPayload {
  issue?: PayloadThread
  pull_request?: PayloadThread
  comment?: PayloadComment
  review?: PayloadComment
  sender?: PayloadAuthor
  repository?: { full_name?: string }
  action?: string
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Reads the actor identity from the event payload. */
export function readActor(): ActorIdentity {
  return readActorFromPayload(context.payload as EventPayload, process.env.GITHUB_ACTOR ?? '')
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
