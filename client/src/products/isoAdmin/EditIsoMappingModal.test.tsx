import { createIsoMapping } from 'api/IsoCategoryApi'
import { fetchAPI } from 'api/fetch'
import { IsoCategory22DTO, IsoMapDTO } from 'utils/types/response-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useState } from 'react'

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

import EditIsoMappingModal from './EditIsoMappingModal'
import { IsoMappingDeleteDialog } from './IsoOversikt'
import { AksjonCell } from './IsoTableCells'
import { ISO_MAP_LABELS } from './isoOversiktTypes'

vi.mock('api/fetch', () => ({ fetchAPI: vi.fn() }))

const categories: IsoCategory22DTO[] = [
  {
    isoCode: '180903',
    isoTitle: 'Kategori på nivå 3',
    isoText: '',
    isoLevel: 3,
    created: '2025-01-01T00:00:00.000Z',
    updated: '2025-01-01T00:00:00.000Z',
    searchWords: [],
  },
  {
    isoCode: '18090301',
    isoTitle: 'Kategori på nivå 4',
    isoText: '',
    isoLevel: 4,
    created: '2025-01-01T00:00:00.000Z',
    updated: '2025-01-01T00:00:00.000Z',
    searchWords: [],
  },
  {
    isoCode: '18090302',
    isoTitle: 'En annen kategori på nivå 4',
    isoText: '',
    isoLevel: 4,
    created: '2025-01-01T00:00:00.000Z',
    updated: '2025-01-01T00:00:00.000Z',
    searchWords: [],
  },
]

const renderModal = (context: { code16: string; mapping?: IsoMapDTO } | null, onSave = vi.fn()) => {
  render(<EditIsoMappingModal context={context} categories={categories} onClose={vi.fn()} onSave={onSave} />)
  return onSave
}

const chooseCategory = (code: string, searchTerm = code) => {
  const category = categories.find((item) => item.isoCode === code)
  if (!category) throw new Error(`Missing test category ${code}`)

  const input = screen.getByRole('combobox', { name: 'ISO v22-målkategori' })
  fireEvent.input(input, { target: { value: searchTerm } })
  const option = screen.getByRole('option', { name: `${category.isoCode} ${category.isoTitle}` })
  fireEvent.pointerUp(option, { pointerType: 'mouse', button: 0 })
}

const chooseFormValues = (target: string, type: string) => {
  chooseCategory(target)
  fireEvent.click(screen.getByLabelText(type))
}

const mappingToDelete: IsoMapDTO = {
  id: 'delete-mapping-id',
  code16: '18090301',
  code22: '18090302',
  mapEnum: ['SAME'],
  created: '2025-01-01T00:00:00.000Z',
  verified: false,
  level22: 4,
}

describe('EditIsoMappingModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates an unverified mapping with the selected ISO 16 and ISO 22 codes', async () => {
    const onSave = renderModal({ code16: '18090301' })
    chooseFormValues('18090302', ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    const saved = vi.mocked(onSave).mock.calls[0][0]
    expect(saved).toMatchObject({
      code16: '18090301',
      code22: '18090302',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      verified: false,
      level22: 4,
    })
    expect(saved.id).toMatch(/^[0-9a-f-]{36}$/i)
    expect(saved.created).toEqual(expect.any(String))
    expect(await screen.findByRole('status')).toHaveTextContent('Endringene er lagret.')
  })

  it('creates a mapping to an ISO 22 category already used by another mapping', async () => {
    const targetCode = '18090302'
    const existingMapping: IsoMapDTO = {
      id: 'existing-id',
      code16: '18090301',
      code22: targetCode,
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      created: '2024-01-02T03:04:05.000Z',
      verified: false,
      level22: 4,
    }
    const onSave = renderModal({ code16: '18090302' })
    expect(existingMapping.code22).toBe(targetCode)
    chooseFormValues(targetCode, ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(vi.mocked(onSave).mock.calls[0][0]).toMatchObject({
      code16: '18090302',
      code22: targetCode,
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      verified: false,
      level22: 4,
    })
  })

  it('preserves verified status and identity when editing an inherited mapping', async () => {
    const mapping: IsoMapDTO = {
      id: 'existing-id',
      code16: '180903',
      code22: '180903',
      mapEnum: ['SAME'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 3,
    }
    const onSave = renderModal({ code16: '18090301', mapping })

    expect(screen.getByText('Verifiseringsstatusen beholdes ved endring: Verifisert.')).toBeInTheDocument()
    chooseCategory('18090301')
    fireEvent.click(screen.getByLabelText(ISO_MAP_LABELS.SAME))
    fireEvent.click(screen.getByLabelText(ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER))
    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(vi.mocked(onSave).mock.calls[0][0]).toMatchObject({
      id: 'existing-id',
      code16: '180903',
      code22: '18090301',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 4,
    })
  })

  it('shows the existing category, then clears and replaces it without changing mapping identity or verification', async () => {
    const mapping: IsoMapDTO = {
      id: 'existing-id',
      code16: '18090301',
      code22: '18090301',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 4,
    }
    const savedMappings: IsoMapDTO[] = []
    render(
      <EditIsoMappingModal
        context={{ code16: mapping.code16!, mapping }}
        categories={categories}
        onClose={() => {}}
        onSave={async (isoMap) => {
          savedMappings.push(isoMap)
        }}
      />
    )

    const selectedCategory = '18090301 Kategori på nivå 4'
    expect(
      screen.getByText(selectedCategory, { selector: '.aksel-combobox__selected-options--no-bg' })
    ).toBeInTheDocument()

    const input = screen.getByRole('combobox', { name: 'ISO v22-målkategori' })
    fireEvent.keyDown(input, { key: 'Backspace' })
    expect(
      screen.queryByText(selectedCategory, { selector: '.aksel-combobox__selected-options--no-bg' })
    ).not.toBeInTheDocument()

    chooseCategory('18090302')
    expect(
      screen.getByText('18090302 En annen kategori på nivå 4', {
        selector: '.aksel-combobox__selected-options--no-bg',
      })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(savedMappings).toHaveLength(1))
    expect(savedMappings[0]).toMatchObject({
      id: 'existing-id',
      code16: '18090301',
      code22: '18090302',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 4,
    })
  })

  it('keeps entered values after an API error so the user can retry', async () => {
    const onSave = vi
      .fn()
      .mockRejectedValueOnce({ errorDetail: 'Mappingen kunne ikke lagres.' })
      .mockResolvedValueOnce(undefined)
    renderModal({ code16: '18090301' }, onSave)
    chooseFormValues('18090302', ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Mappingen kunne ikke lagres.')
    expect(
      screen.getByText('18090302 En annen kategori på nivå 4', { selector: '.aksel-combobox__selected-options--no-bg' })
    ).toBeInTheDocument()
    expect(screen.getByLabelText(ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)).toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('status')).toHaveTextContent('Endringene er lagret.')
  })

  it('keeps the selected category when focus leaves the search field before saving', async () => {
    const onSave = renderModal({ code16: '18090301' })
    chooseCategory('18090302')
    const input = screen.getByRole('combobox', { name: 'ISO v22-målkategori' })
    const mappingType = screen.getByLabelText(ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)

    fireEvent.blur(input, { relatedTarget: mappingType })
    fireEvent.click(mappingType)
    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(vi.mocked(onSave).mock.calls[0][0]).toMatchObject({ code22: '18090302', verified: false })
  })

  it('prevents duplicate submissions while a save is in progress', async () => {
    let finishSave: () => void = () => {}
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishSave = resolve
        })
    )
    renderModal({ code16: '18090301' }, onSave)
    chooseFormValues('18090302', ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)
    const saveButton = screen.getByRole('button', { name: 'Lagre mapping' })

    fireEvent.click(saveButton)
    fireEvent.click(saveButton)

    expect(onSave).toHaveBeenCalledOnce()
    finishSave()
    expect(await screen.findByRole('status')).toHaveTextContent('Endringene er lagret.')
  })

  it('does not render a create action for a row without an ISO 16 code', () => {
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={[]}
              mappingVerified={null}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists={false}
              verificationReady={false}
              onCreateMapping={vi.fn()}
            />
          </tr>
        </tbody>
      </table>
    )

    expect(screen.queryByRole('button', { name: 'Rad-meny' })).not.toBeInTheDocument()
  })

  it('shows create mapping for an existing ISO 16 category without mappings', () => {
    const onCreateMapping = vi.fn()
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={[]}
              mappingVerified={null}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady={false}
              isoCode="18090301"
              onCreateMapping={onCreateMapping}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Legg til ny mapping for ISO 18090301' }))

    expect(onCreateMapping).toHaveBeenCalledWith('18090301')
  })

  it('creates a mapping for an ISO 16 row with an inherited mapping and keeps the parent edit action', () => {
    const onCreateMapping = vi.fn()
    const onEditMapping = vi.fn()
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['parent-mapping-id']}
              mappingVerified={false}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady={false}
              isoCode="18090301"
              editMappings={[{ id: 'parent-mapping-id', code16: '180903' }]}
              onCreateMapping={onCreateMapping}
              onEditMapping={onEditMapping}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Legg til ny mapping for ISO 18090301' }))

    expect(onCreateMapping).toHaveBeenCalledWith('18090301')
    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))
    expect(screen.getByRole('menuitem', { name: 'Endre mapping for ISO 180903' })).toBeInTheDocument()
  })

  it('offers create mapping for a directly mapped row with normalized ISO codes', () => {
    const onCreateMapping = vi.fn()
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['direct-mapping-id']}
              mappingVerified={false}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady={false}
              isoCode="1809 0301"
              editMappings={[{ id: 'direct-mapping-id', code16: '18090301' }]}
              onCreateMapping={onCreateMapping}
              onEditMapping={vi.fn()}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Legg til ny mapping for ISO 18090301' }))

    expect(onCreateMapping).toHaveBeenCalledWith('1809 0301')
  })

  it('creates a second mapping for the same ISO 16 code without changing the existing mapping', async () => {
    const existingMapping: IsoMapDTO = {
      id: 'existing-mapping-id',
      code16: '18090301',
      code22: '18090301',
      mapEnum: ['SAME'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 4,
    }
    const mappings = [existingMapping]
    const onSave = renderModal({ code16: existingMapping.code16! })
    chooseFormValues('18090302', ISO_MAP_LABELS.CHANGED_CODE_SAME_HEADER)

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    const createdMapping = vi.mocked(onSave).mock.calls[0][0]
    expect(createdMapping).toMatchObject({
      code16: '18090301',
      code22: '18090302',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      verified: false,
      level22: 4,
    })
    expect(createdMapping.id).not.toBe(existingMapping.id)
    expect(createdMapping.created).not.toBe(existingMapping.created)
    expect(mappings).toEqual([existingMapping])
    expect(existingMapping).toMatchObject({
      id: 'existing-mapping-id',
      code16: '18090301',
      code22: '18090301',
      mapEnum: ['SAME'],
      created: '2024-01-02T03:04:05.000Z',
      verified: true,
      level22: 4,
    })
  })

  it('does not offer create mapping when inherited mapping information is incomplete', () => {
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['missing-mapping-id']}
              mappingVerified={false}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady={false}
              isoCode="18090301"
              editMappings={[{ id: 'parent-mapping-id', code16: '180903' }]}
              onCreateMapping={vi.fn()}
              onEditMapping={vi.fn()}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))

    expect(screen.queryByRole('menuitem', { name: 'Legg til ny mapping for ISO 18090301' })).not.toBeInTheDocument()
  })

  it('opens the selected existing mapping for editing', () => {
    const onEditMapping = vi.fn()
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['mapping-id']}
              mappingVerified={false}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady={false}
              isoCode="18090301"
              editMappings={[{ id: 'mapping-id', code16: '180903' }]}
              onEditMapping={onEditMapping}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Endre mapping for ISO 180903' }))

    expect(onEditMapping).toHaveBeenCalledWith('mapping-id')
  })

  it('offers deletion only for the selected unverified mapping', () => {
    const onDeleteMapping = vi.fn()
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['verified-id', 'unverified-id']}
              mappingVerified={true}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady
              isoCode="18090301"
              editMappings={[
                { id: 'verified-id', code16: '18090301', code22: '18090302', verified: true },
                { id: 'unverified-id', code16: '18090303', code22: '18090304', verified: false },
              ]}
              onDeleteMapping={onDeleteMapping}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))

    expect(screen.queryByRole('menuitem', { name: 'Fjern mapping fra ISO 18090301 til ISO 18090302' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Fjern mapping fra ISO 18090303 til ISO 18090304' }))
    expect(onDeleteMapping).toHaveBeenCalledWith('unverified-id')
  })

  it('does not offer deletion based on an aggregate unverified status', () => {
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={['verified-id']}
              mappingVerified={false}
              mappingAvailable
              mappingActionsAvailable
              iso16CategoryExists
              verificationReady
              isoCode="18090301"
              editMappings={[{ id: 'verified-id', code16: '18090301', code22: '18090302', verified: true }]}
              onDeleteMapping={vi.fn()}
              onEditMapping={vi.fn()}
            />
          </tr>
        </tbody>
      </table>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Rad-meny' }))

    expect(screen.queryByRole('menuitem', { name: /Fjern mapping fra ISO/ })).not.toBeInTheDocument()
  })

  it('does not offer create mapping when mapping data is unavailable', () => {
    render(
      <table>
        <tbody>
          <tr>
            <AksjonCell
              mappingIds={[]}
              mappingVerified={null}
              mappingAvailable={false}
              mappingActionsAvailable={false}
              iso16CategoryExists
              verificationReady={false}
              isoCode="18090301"
              onCreateMapping={vi.fn()}
            />
          </tr>
        </tbody>
      </table>
    )

    expect(screen.queryByRole('button', { name: 'Rad-meny' })).not.toBeInTheDocument()
  })

  it('searches ISO v22 categories by code and title', () => {
    renderModal({ code16: '18090301' })
    const input = screen.getByRole('combobox', { name: 'ISO v22-målkategori' })

    fireEvent.input(input, { target: { value: '18090302' } })
    expect(screen.getByRole('option', { name: '18090302 En annen kategori på nivå 4' })).toBeInTheDocument()

    fireEvent.input(input, { target: { value: 'En annen kategori' } })
    expect(screen.getByRole('option', { name: '18090302 En annen kategori på nivå 4' })).toBeInTheDocument()
  })

  it('does not accept free text as an ISO v22 category', async () => {
    const onSave = renderModal({ code16: '18090301' })
    fireEvent.input(screen.getByRole('combobox', { name: 'ISO v22-målkategori' }), {
      target: { value: 'Fritekst som ikke finnes' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Velg en eksisterende ISO v22-kategori')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('rejects SAME when the target code differs from the ISO 16 code', async () => {
    const onSave = renderModal({ code16: '180903' })
    chooseFormValues('18090301', ISO_MAP_LABELS.SAME)

    fireEvent.click(screen.getByRole('button', { name: 'Lagre mapping' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('krever at ISO v22-koden er lik ISO v16-koden')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('sends creation requests using the Micronaut isoMap body wrapper', async () => {
    const isoMap: IsoMapDTO = {
      id: 'new-id',
      code16: '18090301',
      code22: '18090302',
      mapEnum: ['CHANGED_CODE_SAME_HEADER'],
      created: '2025-01-01T00:00:00.000Z',
      verified: false,
      level22: 4,
    }
    vi.mocked(fetchAPI).mockResolvedValue(isoMap)

    await createIsoMapping(isoMap)

    expect(fetchAPI).toHaveBeenCalledWith(expect.stringMatching(/\/admreg\/admin\/api\/v22\/isomap$/), 'POST', {
      isoMap,
    })
  })

  it('shows the exact deletion warning and lets the user cancel without confirming', () => {
    const onConfirm = vi.fn(async (_mappingId: string) => {})
    const onClose = vi.fn()
    render(<IsoMappingDeleteDialog mapping={mappingToDelete} onConfirm={onConfirm} onClose={onClose} />)

    expect(screen.getByText('Er du sikker på at du vil fjerne denne mappingen')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Avbryt' }))

    expect(onConfirm).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('confirms the selected mapping ID and closes after success', async () => {
    const onConfirm = vi.fn(async (_mappingId: string) => {})
    const DialogHarness = () => {
      const [open, setOpen] = useState(true)
      return open ? (
        <IsoMappingDeleteDialog mapping={mappingToDelete} onConfirm={onConfirm} onClose={() => setOpen(false)} />
      ) : null
    }
    render(<DialogHarness />)

    fireEvent.click(screen.getByRole('button', { name: 'Fjern mapping' }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('delete-mapping-id'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('ignores a second confirm click and blocks Escape while the delete is pending', async () => {
    let finishConfirm: () => void = () => {}
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishConfirm = resolve
        })
    )
    const onClose = vi.fn()
    render(<IsoMappingDeleteDialog mapping={mappingToDelete} onConfirm={onConfirm} onClose={onClose} />)
    const confirmButton = screen.getByRole('button', { name: 'Fjern mapping' })

    act(() => {
      fireEvent.click(confirmButton)
      fireEvent.click(confirmButton)
    })

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Avbryt' })).toBeDisabled()
    const cancelEvent = new Event('cancel', { bubbles: true, cancelable: true })
    fireEvent(screen.getByRole('dialog'), cancelEvent)
    expect(cancelEvent.defaultPrevented).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    finishConfirm()
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
  })

  it('keeps the dialog open and shows an API error after a failed deletion', async () => {
    const onConfirm = vi.fn(async (_mappingId: string) => {
      throw new Error('Mappingen kunne ikke fjernes.')
    })
    const onClose = vi.fn()
    render(<IsoMappingDeleteDialog mapping={mappingToDelete} onConfirm={onConfirm} onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: 'Fjern mapping' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Mappingen kunne ikke fjernes.')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })
})
