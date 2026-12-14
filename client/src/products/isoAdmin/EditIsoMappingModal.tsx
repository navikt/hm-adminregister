import { useRef, useState } from 'react'

import { IsoCategory22DTO, IsoMapDTO } from 'utils/types/response-types'
import { v4 as uuidv4 } from 'uuid'

import {
  Alert,
  BodyShort,
  Button,
  Checkbox,
  CheckboxGroup,
  HStack,
  Modal,
  UNSAFE_Combobox,
  VStack,
} from '@navikt/ds-react'

import { extractErrorMessage } from './errorUtils'
import { ISO_MAP_LABELS, IsoMapEnum } from './isoOversiktTypes'

type EditIsoMappingContext = {
  code16: string
  mapping?: IsoMapDTO
}

const normalizeCode = (code: string) => code.replace(/\s/g, '')

const EditIsoMappingModal = ({
  context,
  categories,
  onClose,
  onSave,
}: {
  context: EditIsoMappingContext | null
  categories: IsoCategory22DTO[]
  onClose: () => void
  onSave: (isoMap: IsoMapDTO) => Promise<void>
}) => {
  const [targetCode, setTargetCode] = useState(() => {
    if (!context?.mapping) return ''
    return normalizeCode(
      context.mapping.mapEnum.includes('SAME') ? (context.mapping.code16 ?? '') : (context.mapping.code22 ?? '')
    )
  })
  const [mapTypes, setMapTypes] = useState<IsoMapEnum[]>(() => context?.mapping?.mapEnum ?? [])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const submitting = useRef(false)

  if (!context?.code16.trim()) return null

  const validCategories = categories
    .filter(
      (category) =>
        (category.isoLevel === 3 || category.isoLevel === 4) &&
        normalizeCode(category.isoCode).length === category.isoLevel * 2
    )
    .sort((a, b) => a.isoCode.localeCompare(b.isoCode))
  const targetOptions = validCategories.map((category) => ({
    label: `${category.isoCode} ${category.isoTitle}`,
    value: normalizeCode(category.isoCode),
  }))
  const selectedCategory = validCategories.find((category) => normalizeCode(category.isoCode) === targetCode)
  const selectedOption = targetOptions.find((option) => option.value === targetCode)
  const code16 = context.mapping?.code16 ?? context.code16
  const isEditing = !!context.mapping
  const statusText = context.mapping?.verified ? 'Verifisert' : 'Ikke verifisert'

  const handleSave = async () => {
    if (submitting.current || saved) return
    setError(null)
    if (!selectedCategory) {
      setError('Velg en eksisterende ISO v22-kategori på nivå 3 eller 4.')
      return
    }
    if (mapTypes.length === 0) {
      setError('Velg minst én mappingtype.')
      return
    }
    if (mapTypes.includes('SAME') && normalizeCode(code16) !== normalizeCode(selectedCategory.isoCode)) {
      setError('Mappingtypen «Ingenting er endret» krever at ISO v22-koden er lik ISO v16-koden.')
      return
    }

    const isoMap: IsoMapDTO = isEditing
      ? {
          ...context.mapping!,
          code16,
          code22: normalizeCode(selectedCategory.isoCode),
          mapEnum: mapTypes,
          level22: selectedCategory.isoLevel,
        }
      : {
          id: uuidv4(),
          code16: normalizeCode(context.code16),
          code22: normalizeCode(selectedCategory.isoCode),
          mapEnum: mapTypes,
          created: new Date().toISOString(),
          verified: false,
          level22: selectedCategory.isoLevel,
        }

    submitting.current = true
    setSaving(true)
    try {
      await onSave(isoMap)
      setSaved(true)
    } catch (saveError) {
      setError(extractErrorMessage(saveError))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      header={{ heading: isEditing ? 'Endre ISO v16-mapping' : 'Opprett ISO v16-mapping' }}
      onClose={onClose}
      placement="top"
    >
      <Modal.Body>
        <VStack gap="space-16">
          <BodyShort>
            ISO v16-kode: <strong>{code16}</strong>
          </BodyShort>
          {isEditing && (
            <Alert variant="info" size="small">
              Verifiseringsstatusen beholdes ved endring: {statusText}.
            </Alert>
          )}
          {error && (
            <Alert variant="error" size="small" role="alert">
              {error}
            </Alert>
          )}
          {saved && (
            <Alert variant="success" size="small" role="status">
              Endringene er lagret.
            </Alert>
          )}
          <UNSAFE_Combobox
            label="ISO v22-målkategori"
            description="Søk på kode eller tittel, og velg en eksisterende kategori på nivå 3 eller 4."
            options={targetOptions}
            selectedOptions={selectedOption ? [selectedOption] : []}
            onToggleSelected={(option, isSelected, isCustomOption) => {
              if (!isCustomOption) {
                setTargetCode(isSelected ? option : '')
              }
              setError(null)
              setSaved(false)
            }}
            error={error && !selectedCategory ? error : undefined}
            disabled={saving || saved}
          />
          <CheckboxGroup
            legend="Mappingtyper"
            value={mapTypes}
            onChange={(values) => {
              setMapTypes(values as IsoMapEnum[])
              setError(null)
              setSaved(false)
            }}
            error={error && mapTypes.length === 0 ? error : undefined}
            disabled={saving || saved}
          >
            {(Object.entries(ISO_MAP_LABELS) as [IsoMapEnum, string][]).map(([type, label]) => (
              <Checkbox key={type} value={type}>
                {label}
              </Checkbox>
            ))}
          </CheckboxGroup>
        </VStack>
      </Modal.Body>
      <Modal.Footer>
        <HStack gap="space-8">
          {!saved && (
            <Button type="button" onClick={handleSave} loading={saving}>
              Lagre mapping
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            {saved ? 'Lukk' : 'Avbryt'}
          </Button>
        </HStack>
      </Modal.Footer>
    </Modal>
  )
}

export default EditIsoMappingModal
