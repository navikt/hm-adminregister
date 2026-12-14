import { beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteIsoMapping } from './IsoCategoryApi'

describe('deleteIsoMapping', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('deletes a mapping with credentials and accepts a 204 response', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, text: vi.fn() })

    await expect(deleteIsoMapping('mapping-123')).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/admreg\/admin\/api\/v22\/isomap\/mapping-123$/), {
      method: 'DELETE',
      credentials: 'include',
    })
  })

  it('uses the JSON message for a 409 response', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 409,
      statusText: 'Conflict',
      text: async () => JSON.stringify({ message: 'Mappingen er i bruk.' }),
    })

    await expect(deleteIsoMapping('mapping-123')).rejects.toThrow('Mappingen er i bruk.')
  })

  it('uses an HTTP status fallback for an empty 404 response', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, statusText: '', text: async () => '' })

    await expect(deleteIsoMapping('mapping-123')).rejects.toThrow('Klarte ikke å fjerne mappingen (HTTP 404).')
  })

  it('keeps a plain-text message for a non-JSON 404 response', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found', text: async () => 'Ukjent mapping.' })

    await expect(deleteIsoMapping('mapping-123')).rejects.toThrow('Ukjent mapping.')
  })
})
