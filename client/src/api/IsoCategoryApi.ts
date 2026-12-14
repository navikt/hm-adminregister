import { fetchAPI } from 'api/fetch'
import { HM_REGISTER_URL } from 'environments'
import { Iso22DTO, IsoCategory22DTO, IsoCategoryDTO, IsoMapDTO } from 'utils/types/response-types'

export const getAllIsoCategories = (): Promise<IsoCategoryDTO[]> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/api/v1/isocategories`, 'GET')

export const getAllIsoCategories22 = (): Promise<IsoCategory22DTO[]> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/api/v22/isocategories`, 'GET')

export const getAllIsoMappings = (): Promise<IsoMapDTO[]> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/admin/api/v22/isomap`, 'GET')

export const createIsoMapping = (isoMap: IsoMapDTO): Promise<IsoMapDTO> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/admin/api/v22/isomap`, 'POST', { isoMap })

export const updateIsoMapping = (isoMap: IsoMapDTO): Promise<IsoMapDTO> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/admin/api/v22/isomap/${isoMap.id}`, 'PUT', { isoMap })

export const deleteIsoMapping = async (mappingId: string): Promise<void> => {
  const response = await fetch(
    `${HM_REGISTER_URL()}/admreg/admin/api/v22/isomap/${encodeURIComponent(mappingId)}`,
    { method: 'DELETE', credentials: 'include' }
  )

  if (response.ok) return

  const responseText = await response.text()
  let message = responseText
  try {
    const body = responseText ? JSON.parse(responseText) : undefined
    message = body?.message || body?._embedded?.errors?.[0]?.message || body?.errorDetail || responseText
  } catch {
    message = responseText
  }

  const fallback = `Klarte ikke å fjerne mappingen (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}).`
  throw new Error(message || fallback)
}

// Oppretter en ny ISO 22-kategori (brukes for å legge til et manglende nivå 4-kodepunkt under en
// eksisterende nivå 1-3-kategori). Backend overstyrer createdByUser/updatedByUser/created/updated,
// men id/createdBy/updatedBy må sendes fra klienten (se Iso22AdminController.createIso).
export const createIso22Category = (iso: Iso22DTO): Promise<Iso22DTO> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/admin/api/v22/isocategory`, 'POST', iso)

export const getIso22Category = (isoCode: string, signal?: AbortSignal): Promise<Iso22DTO> =>
  fetchAPI(
    `${HM_REGISTER_URL()}/admreg/admin/api/v22/isocategory/${encodeURIComponent(isoCode)}`,
    'GET',
    undefined,
    signal
  )

export const updateIso22Category = (iso: Iso22DTO): Promise<Iso22DTO> =>
  fetchAPI(`${HM_REGISTER_URL()}/admreg/admin/api/v22/isocategory/${encodeURIComponent(iso.isoCode)}`, 'PUT', iso)
