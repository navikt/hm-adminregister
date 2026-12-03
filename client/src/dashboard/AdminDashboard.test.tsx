import { PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'

import AdminDashboard from 'dashboard/AdminDashboard'
import { apiPath } from 'mocks/apiPath'
import { server } from 'mocks/server'
import { HttpResponse, http } from 'msw'
import { SWRConfig } from 'swr'
import { useAuthStore } from 'utils/store/useAuthStore'
import { afterEach, expect, test, vi } from 'vitest'

import { act, render, screen, within } from '@testing-library/react'

vi.mock('utils/swr-hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('utils/swr-hooks')>()
  return {
    ...actual,
    useCountSeriesToApprove: () => ({ count: 0, isLoading: false, error: undefined }),
    usePartsMissingHmsArtNr: () => ({
      count: 0,
      isLoading: false,
      error: undefined,
      data: [],
      mutate: () => undefined,
    }),
    useNews: () => ({ data: { content: [] }, isLoading: false, error: undefined }),
  }
})

const agreements = Array.from({ length: 7 }, (_, index) => ({
  id: `agreement-${index + 1}`,
  title: `Avtale ${index + 1}`,
  reference: `REF-${index + 1}`,
  agreementStatus: 'ACTIVE',
  expired: `2040-02-${String(index + 3).padStart(2, '0')}T00:15:00`,
}))

const response = (content: typeof agreements) => ({
  content,
  pageable: { number: 0, size: 5 },
  totalSize: content.length,
  totalPages: 1,
})

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

const waitForAgreementResponse = () => {
  const responseReceived = deferred<void>()
  const onResponseMocked = ({ request }: { request: Request }) => {
    if (!request.url.includes('admin/api/v1/agreement/registrations')) return
    server.events.removeListener('response:mocked', onResponseMocked)
    responseReceived.resolve()
  }
  server.events.on('response:mocked', onResponseMocked)
  return responseReceived.promise
}

const setLoggedInAdmin = () =>
  useAuthStore.setState({
    loggedInUser: {
      isAdmin: true,
      isHmsUser: false,
      isAdminOrHmsUser: true,
      isSupplier: false,
      userId: 'admin',
      supplierId: undefined,
      userName: undefined,
      supplierName: undefined,
      exp: undefined,
    },
  })

const renderDashboard = () => {
  const wrapper = ({ children }: PropsWithChildren) => (
    <SWRConfig value={{ provider: () => new Map(), revalidateOnFocus: false, shouldRetryOnError: false }}>
      <MemoryRouter>{children}</MemoryRouter>
    </SWRConfig>
  )
  return render(<AdminDashboard />, { wrapper })
}

afterEach(() => {
  useAuthStore.setState({ loggedInUser: undefined })
})

test('shows at most five expiring agreements from one sorted list request without loading agreement details', async () => {
  setLoggedInAdmin()
  let listRequests = 0
  let detailRequests = 0
  let requestUrl: URL | undefined
  server.use(
    http.get(apiPath('admin/api/v1/agreement/registrations'), ({ request }) => {
      listRequests += 1
      requestUrl = new URL(request.url)
      return HttpResponse.json(response(agreements))
    }),
    http.get(apiPath('admin/api/v1/agreement/registrations/:id'), () => {
      detailRequests += 1
      return HttpResponse.json({})
    })
  )

  renderDashboard()

  const section = await screen.findByRole('region', { name: 'Avtaler som utløper innen 14 dager' })
  const heading = within(section).getByRole('heading', { level: 2, name: 'Avtaler som utløper innen 14 dager' })
  expect(heading).toBeInTheDocument()
  expect(section).toHaveAttribute('data-color', 'danger')
  expect(within(section).queryByRole('alert')).not.toBeInTheDocument()
  const links = within(section!).getAllByRole('link', { name: /Avtale/ })
  expect(links).toHaveLength(5)
  expect(links[0]).toHaveAttribute('href', '/rammeavtaler/agreement-1')
  expect(within(section!).getByText('Utløper 03.02.2040')).toBeInTheDocument()
  expect(within(section!).getByText('Viser de fem avtalene som utløper først.')).toBeInTheDocument()
  expect(within(section!).queryByRole('link', { name: 'Avtale 6' })).not.toBeInTheDocument()

  expect(listRequests).toBe(1)
  expect(requestUrl?.searchParams.get('filter')).toBe('EXPIRING')
  expect(requestUrl?.searchParams.get('page')).toBe('0')
  expect(requestUrl?.searchParams.get('size')).toBe('5')
  expect(requestUrl?.searchParams.getAll('sort')).toEqual(['expired,ASC', 'id,ASC'])
  expect(detailRequests).toBe(0)
})

test('shows expiring agreements only after the delayed response arrives', async () => {
  setLoggedInAdmin()
  const handlerStarted = deferred<void>()
  const releaseResponse = deferred<void>()
  server.use(
    http.get(apiPath('admin/api/v1/agreement/registrations'), async () => {
      handlerStarted.resolve()
      await releaseResponse.promise
      return HttpResponse.json(response(agreements))
    })
  )

  renderDashboard()

  await handlerStarted.promise
  expect(screen.queryByRole('region', { name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { level: 2, name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()

  releaseResponse.resolve()
  expect(await screen.findByRole('region', { name: 'Avtaler som utløper innen 14 dager' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Avtaler som utløper innen 14 dager' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Oversikt' })).toBeInTheDocument()
})

test('omits the partial-list note when there are five or fewer matching agreements', async () => {
  setLoggedInAdmin()
  server.use(
    http.get(apiPath('admin/api/v1/agreement/registrations'), () =>
      HttpResponse.json(response(agreements.slice(0, 5)))
    )
  )

  renderDashboard()

  const heading = await screen.findByRole('heading', { name: 'Avtaler som utløper innen 14 dager' })
  const section = heading.closest('section')
  expect(section).not.toBeNull()
  expect(within(section!).queryByText('Viser de fem avtalene som utløper først.')).not.toBeInTheDocument()
})

test('keeps the expiring agreements section hidden while an empty response is loading and after it arrives', async () => {
  setLoggedInAdmin()
  const handlerStarted = deferred<void>()
  const releaseResponse = deferred<void>()
  const agreementResponseReceived = waitForAgreementResponse()
  server.use(
    http.get(apiPath('admin/api/v1/agreement/registrations'), async () => {
      handlerStarted.resolve()
      await releaseResponse.promise
      return HttpResponse.json(response([]))
    })
  )

  renderDashboard()

  await handlerStarted.promise
  expect(screen.queryByRole('region', { name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { level: 2, name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()

  await act(async () => {
    releaseResponse.resolve()
    await agreementResponseReceived
  })
  expect(screen.queryByRole('heading', { name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Avtaler som utløper innen 14 dager' })).not.toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Oversikt' })).toBeInTheDocument()
})

test('shows a local error when expiring agreements cannot be loaded', async () => {
  setLoggedInAdmin()
  server.use(
    http.get(apiPath('admin/api/v1/agreement/registrations'), () =>
      HttpResponse.json({ errorMessage: 'Serverfeil' }, { status: 500 })
    )
  )

  renderDashboard()

  expect(await screen.findByRole('region', { name: 'Avtaler som utløper innen 14 dager' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Avtaler som utløper innen 14 dager' })).toBeInTheDocument()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Kunne ikke hente avtalene. Last siden på nytt eller prøv igjen senere.'
  )
  expect(screen.getByRole('heading', { name: 'Oversikt' })).toBeInTheDocument()
})
