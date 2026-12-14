export interface LaunchFlags {
  demo: boolean
}

/**
 * Parses the command-line flags the app understands.
 * Kept pure (argv in, object out) so it can be unit-tested without Electron.
 */
export function parseLaunchFlags(argv: readonly string[]): LaunchFlags {
  return {
    demo: argv.includes('--demo'),
  }
}
