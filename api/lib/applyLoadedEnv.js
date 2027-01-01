/**
 * Copy Vite `loadEnv()` values into `process.env` when the key is unset.
 * File-based API handlers read `process.env`, while Vite middleware receives
 * the `loadEnv()` object. Without this, `.env.local` settings such as
 * `LLM_PROVIDER` and `SQLITE_DB_PATH` apply to only half the server.
 *
 * Existing process env values win, matching Vite's loadEnv precedence.
 *
 * @param {Record<string, string | undefined> | null | undefined} loaded
 * @param {NodeJS.ProcessEnv} [target]
 * @returns {NodeJS.ProcessEnv}
 */
export function applyLoadedEnv(loaded, target = process.env) {
  if (!loaded || typeof loaded !== 'object') return target
  for (const [key, value] of Object.entries(loaded)) {
    if (!key || value === undefined) continue
    if (target[key] === undefined) {
      target[key] = String(value)
    }
  }
  return target
}
