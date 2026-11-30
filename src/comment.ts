import { getOctokit } from '@actions/github'

/** Posts a comment on an issue or pull request thread. */
export async function postComment(
  token: string,
  repository: string,
  issueNumber: number,
  body: string,
): Promise<void> {
  if (!token) {
    throw new Error('A GitHub token is required to post the comment.')
  }

  const [owner, repo] = repository.split('/')
  if (!owner || !repo) {
    throw new Error(`Invalid repository name: ${repository}`)
  }

  await getOctokit(token).rest.issues.createComment({
    owner,
    repo,
    issue_number: issueNumber,
    body,
  })
}
