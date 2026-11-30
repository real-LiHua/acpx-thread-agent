import * as core from '@actions/core'

/**
 * Reads an action input. In addition to the standard `INPUT_<NAME>` variable,
 * this accepts underscore-separated names (e.g. `INPUT_ACPX_ARGS`) so the
 * composite wrapper can stay compatible with the previous bash implementation.
 */
export function getActionInput(name: string, options?: core.InputOptions): string {
  const value = core.getInput(name, options)
  if (value) {
    return value
  }
  return process.env[`INPUT_${name.replace(/[-\s]/g, '_').toUpperCase()}`] ?? ''
}
