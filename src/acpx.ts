import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exec } from '@actions/exec'

export interface AcpxResult {
  exitCode: number
  output: string
}

/** Writes the default prompt to a temporary file for `acpx exec -f`. */
export async function writePromptFile(prompt: string): Promise<string> {
  const filePath = join(tmpdir(), `acpx-action-prompt-${randomUUID()}.txt`)
  await fs.writeFile(filePath, prompt, 'utf8')
  return filePath
}

export async function removePromptFile(filePath: string): Promise<void> {
  await fs.unlink(filePath).catch(() => undefined)
}

/** Runs acpx once, capturing both stdout and stderr as the response. */
export async function runAcpx(
  agent: string,
  extraArgs: string[],
  prompt: string,
  promptFile?: string,
): Promise<AcpxResult> {
  const args = [...extraArgs, agent, 'exec']
  if (promptFile) {
    args.push('-f', promptFile)
  } else {
    args.push(prompt)
  }

  let output = ''
  const exitCode = await exec('acpx', args, {
    ignoreReturnCode: true,
    silent: true,
    listeners: {
      stdout: (data: Buffer) => {
        output += data.toString()
      },
      stderr: (data: Buffer) => {
        output += data.toString()
      },
    },
  })

  return { exitCode, output }
}
