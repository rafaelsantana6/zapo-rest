import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseEnv, resetEnvCache } from '~/config/env'
import { assertPublicUrl } from '~/lib/ssrf-guard'
import { isWebhookHttpAllowed } from '~/webhooks/allow-http'
import { buildTestApp, createInstance, type TestApp } from '../helpers/test-app'

// Literal public IP: no DNS lookup in the test.
const HTTP_URL = 'http://93.184.215.14/hook'
const PROD_ADMIN_KEY = 'a-strong-production-admin-key-123456'

describe('WEBHOOK_ALLOW_HTTP', () => {
  let test: TestApp | undefined

  afterEach(async () => {
    await test?.app.close()
    test = undefined
    vi.unstubAllEnvs()
    resetEnvCache()
  })

  async function register(allow: string | undefined, url: string) {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ADMIN_API_KEY', PROD_ADMIN_KEY)
    if (allow !== undefined) vi.stubEnv('WEBHOOK_ALLOW_HTTP', allow)
    test = await buildTestApp({ withWebhooks: true })
    const instance = await createInstance(test.app, 'hooks-1', PROD_ADMIN_KEY)
    return test.app.inject({
      method: 'POST',
      url: '/v1/webhooks',
      headers: { 'x-api-key': instance.apiKey },
      payload: { url },
    })
  }

  it('defaults to false and keeps HTTPS only in production', () => {
    resetEnvCache()
    expect(parseEnv().WEBHOOK_ALLOW_HTTP).toBe(false)
    expect(isWebhookHttpAllowed({ NODE_ENV: 'production', WEBHOOK_ALLOW_HTTP: false })).toBe(false)
    expect(isWebhookHttpAllowed({ NODE_ENV: 'production', WEBHOOK_ALLOW_HTTP: true })).toBe(true)
    expect(isWebhookHttpAllowed({ NODE_ENV: 'development', WEBHOOK_ALLOW_HTTP: false })).toBe(true)
  })

  it('rejects an http webhook in production by default', async () => {
    const res = await register(undefined, HTTP_URL)
    expect(res.statusCode).toBe(400)
    expect(res.body).toContain('blocked URL scheme')
  })

  it('accepts an http webhook in production when enabled', async () => {
    const res = await register('true', HTTP_URL)
    expect(res.statusCode).toBe(200)
  })

  it('still blocks private and loopback hosts when enabled', async () => {
    const res = await register('true', 'http://10.0.0.1/hook')
    expect(res.statusCode).toBe(400)
    expect(res.body).toContain('non-public')
    await expect(assertPublicUrl('http://127.0.0.1/hook', { allowHttp: true })).rejects.toThrow(/non-public/)
  })

  it('does not open plain http for media downloads', async () => {
    vi.stubEnv('WEBHOOK_ALLOW_HTTP', 'true')
    await expect(assertPublicUrl(HTTP_URL)).rejects.toThrow(/scheme/)
  })
})
