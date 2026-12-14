import { describe, expect, it, vi } from 'vitest'

import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import Iso22CategoryCreateForm from './Iso22CategoryCreateForm'

const renderForm = (suffix: string, existingIsoCodes?: ReadonlySet<string>) => {
  const onCreate = vi.fn().mockResolvedValue(undefined)
  render(
    <Iso22CategoryCreateForm
      parentIsoCode="180903"
      initialValues={{ suffix, isoTitle: 'Testkategori', isoText: '', searchWords: [] }}
      existingIsoCodes={existingIsoCodes}
      onCreate={onCreate}
    />
  )

  return onCreate
}

const submitForm = () => fireEvent.click(screen.getByRole('button', { name: 'Opprett kategori' }))

describe('Iso22CategoryCreateForm', () => {
  it.each(['00', '01', '99'])('allows suffix %s and creates the full ISO code', async (suffix) => {
    const onCreate = renderForm(suffix)

    submitForm()

    await waitFor(() => expect(onCreate).toHaveBeenCalledOnce())
    expect(onCreate).toHaveBeenCalledWith({
      isoCode: `180903${suffix}`,
      isoTitle: 'Testkategori',
      isoText: '',
      searchWords: [],
    })
  })

  it.each(['abc', '123'])('rejects invalid suffix %s', async (suffix) => {
    const onCreate = renderForm(suffix)

    submitForm()

    expect(await screen.findByText('De 2 siste sifrene må være et tall mellom 00 og 99.')).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('rejects suffix 00 when the full ISO code already exists', async () => {
    const onCreate = renderForm('00', new Set(['18090300']))

    submitForm()

    expect(await screen.findByText('ISO 18090300 finnes allerede. Velg andre sifre.')).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })
})
