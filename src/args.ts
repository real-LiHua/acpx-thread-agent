/** Splits an `acpx-args` string into argv tokens, honoring quotes and escapes. */
export function splitCommandArgs(input: string): string[] {
  const args: string[] = []
  let token = ''
  let started = false
  let quote: '"' | "'" | null = null

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]

    if (quote !== null) {
      if (char === '\\' && quote === '"' && index + 1 < input.length) {
        token += input[++index]
      } else if (char === quote) {
        quote = null
      } else {
        token += char
      }
      continue
    }

    if (char === '"' || char === "'") {
      quote = char
      started = true
    } else if (char === '\\' && index + 1 < input.length) {
      token += input[++index]
      started = true
    } else if (/\s/.test(char)) {
      if (started) {
        args.push(token)
        token = ''
        started = false
      }
    } else {
      token += char
      started = true
    }
  }

  if (started) {
    args.push(token)
  }

  return args
}
