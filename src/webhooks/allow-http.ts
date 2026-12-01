import type { Env } from '~/config/env'

/**
 * Whether webhook URLs may use plain `http://`: always outside production, and in
 * production only with `WEBHOOK_ALLOW_HTTP=true`. Private/loopback destinations stay
 * blocked either way, and media downloads do not consult this.
 *
 * @example
 *   await assertPublicUrl(url, { allowHttp: isWebhookHttpAllowed(env) })
 */
export function isWebhookHttpAllowed(env?: Partial<Pick<Env, 'NODE_ENV' | 'WEBHOOK_ALLOW_HTTP'>>): boolean {
  return (env?.NODE_ENV ?? process.env.NODE_ENV) !== 'production' || env?.WEBHOOK_ALLOW_HTTP === true
}
