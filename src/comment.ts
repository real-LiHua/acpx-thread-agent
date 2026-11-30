import { getOctokit } from '@actions/github'
import { isRecentBotComment } from './dedupe'

interface RepositoryRef {
  owner: string
  repo: string
}

function requireToken(token: string): void {
  if (!token) {
    throw new Error('A GitHub token is required to post the comment.')
  }
}

function parseRepository(repository: string): RepositoryRef {
  const [owner, repo] = repository.split('/')
  if (!owner || !repo) {
    throw new Error(`Invalid repository name: ${repository}`)
  }
  return { owner, repo }
}

/** Posts a comment on an issue or pull request thread. */
export async function postComment(
  token: string,
  repository: string,
  issueNumber: number,
  body: string,
): Promise<void> {
  requireToken(token)
  const { owner, repo } = parseRepository(repository)

  await getOctokit(token).rest.issues.createComment({
    owner,
    repo,
    issue_number: issueNumber,
    body,
  })
}

/**
 * Safety net for agents that post their own comment despite the prompt:
 * detects bot comments added while acpx was running.
 */
export async function hasBotCommentSince(
  token: string,
  repository: string,
  issueNumber: number,
  since: Date,
): Promise<boolean> {
  if (!token) {
    return false
  }

  const { owner, repo } = parseRepository(repository)
  const { data: comments } = await getOctokit(token).rest.issues.listComments({
    owner,
    repo,
    issue_number: issueNumber,
    since: since.toISOString(),
    per_page: 100,
  })

  return comments.some((comment) => isRecentBotComment(comment, since.getTime()))
}
