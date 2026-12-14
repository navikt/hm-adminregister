import { MenuElipsisVerticalCircleIcon } from '@navikt/aksel-icons'
import { ActionMenu, Button, HStack, Table, Tag } from '@navikt/ds-react'

import {
  ExtractedProductVariant,
  ISO_MAP_LABELS,
  IsoMapEnum,
  OptionalColumnV1,
  OptionalColumnV22,
  OptionalIsoLevel,
  SortDir,
  SortKey,
} from './isoOversiktTypes'

export const SortHeader = ({
  label,
  active,
  dir,
  onClick,
}: {
  label: string
  active: boolean
  dir: SortDir
  onClick: () => void
}) => (
  <Table.HeaderCell scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button
      onClick={onClick}
      style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'inherit', padding: 0 }}
      aria-label={
        active
          ? `${label}, sortert ${dir === 'asc' ? 'stigende' : 'synkende'}. Aktiver for å snu sorteringen`
          : `${label}, sorter stigende`
      }
    >
      {label}
      <span aria-hidden="true">{active ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}</span>
    </button>
  </Table.HeaderCell>
)

export type IsoTitlesV1 = Pick<
  ExtractedProductVariant,
  'iso1Title' | 'iso2Title' | 'iso3Title' | 'iso4Title' | 'iso4Text' | 'iso4SearchWords'
>
export type IsoTitlesV22 = Pick<
  ExtractedProductVariant,
  'iso22Lvl1Title' | 'iso22Lvl2Title' | 'iso22Lvl3Title' | 'iso22Lvl4Title' | 'iso22Lvl4Text' | 'iso22Lvl4SearchWords'
>

export const OptionalTitleHeadersV1 = ({ visible }: { visible: Set<OptionalColumnV1> }) => (
  <>
    {visible.has('v16 nivå 1 tittel') && <Table.HeaderCell scope="col">v16 - 1 tittel</Table.HeaderCell>}
    {visible.has('v16 nivå 2 tittel') && <Table.HeaderCell scope="col">v16 - 2 tittel</Table.HeaderCell>}
    {visible.has('v16 nivå 3 tittel') && <Table.HeaderCell scope="col">v16 - 3 tittel</Table.HeaderCell>}
    {visible.has('v16 nivå 4 tittel') && <Table.HeaderCell scope="col">v16 - 4 tittel</Table.HeaderCell>}
    {visible.has('v16 forklaring') && <Table.HeaderCell scope="col">v16 - forklaring</Table.HeaderCell>}
    {visible.has('v16 søkeord') && <Table.HeaderCell scope="col">v16 - søkeord</Table.HeaderCell>}
  </>
)

export const OptionalTitleCellsV1 = ({ visible, row }: { visible: Set<OptionalColumnV1>; row: IsoTitlesV1 }) => (
  <>
    {visible.has('v16 nivå 1 tittel') && <Table.DataCell>{row.iso1Title}</Table.DataCell>}
    {visible.has('v16 nivå 2 tittel') && <Table.DataCell>{row.iso2Title}</Table.DataCell>}
    {visible.has('v16 nivå 3 tittel') && <Table.DataCell>{row.iso3Title}</Table.DataCell>}
    {visible.has('v16 nivå 4 tittel') && <Table.DataCell>{row.iso4Title}</Table.DataCell>}
    {visible.has('v16 forklaring') && <Table.DataCell>{row.iso4Text}</Table.DataCell>}
    {visible.has('v16 søkeord') && <Table.DataCell>{row.iso4SearchWords}</Table.DataCell>}
  </>
)

export const OptionalTitleHeadersV22 = ({ visible }: { visible: Set<OptionalColumnV22> }) => (
  <>
    {visible.has('v22 nivå 1 tittel') && <Table.HeaderCell scope="col">v22 - 1 tittel</Table.HeaderCell>}
    {visible.has('v22 nivå 2 tittel') && <Table.HeaderCell scope="col">v22 - 2 tittel</Table.HeaderCell>}
    {visible.has('v22 nivå 3 tittel') && <Table.HeaderCell scope="col">v22 - 3 tittel</Table.HeaderCell>}
    {visible.has('v22 nivå 4 tittel') && <Table.HeaderCell scope="col">v22 - 4 tittel</Table.HeaderCell>}
    {visible.has('v22 forklaring') && <Table.HeaderCell scope="col">v22 - forklaring</Table.HeaderCell>}
    {visible.has('v22 søkeord') && <Table.HeaderCell scope="col">v22 - søkeord</Table.HeaderCell>}
  </>
)

export const OptionalTitleCellsV22 = ({ visible, row }: { visible: Set<OptionalColumnV22>; row: IsoTitlesV22 }) => (
  <>
    {visible.has('v22 nivå 1 tittel') && <Table.DataCell>{row.iso22Lvl1Title}</Table.DataCell>}
    {visible.has('v22 nivå 2 tittel') && <Table.DataCell>{row.iso22Lvl2Title}</Table.DataCell>}
    {visible.has('v22 nivå 3 tittel') && <Table.DataCell>{row.iso22Lvl3Title}</Table.DataCell>}
    {visible.has('v22 nivå 4 tittel') && <Table.DataCell>{row.iso22Lvl4Title}</Table.DataCell>}
    {visible.has('v22 forklaring') && <Table.DataCell>{row.iso22Lvl4Text}</Table.DataCell>}
    {visible.has('v22 søkeord') && <Table.DataCell>{row.iso22Lvl4SearchWords}</Table.DataCell>}
  </>
)

export const IsoLevelHeaders = ({
  sortKey,
  sortDir,
  onSort,
  visibleLevels,
}: {
  sortKey: SortKey
  sortDir: SortDir
  onSort: (key: SortKey) => void
  visibleLevels: Set<OptionalIsoLevel>
}) => (
  <>
    {(['iso1', 'iso2', 'iso3', 'iso4'] as const).map((k, i) =>
      i === 3 || visibleLevels.has((i + 1) as OptionalIsoLevel) ? (
        <SortHeader
          key={k}
          label={`v16 - nivå ${i + 1}`}
          active={sortKey === k}
          dir={sortDir}
          onClick={() => onSort(k)}
        />
      ) : null
    )}
  </>
)

export const IsoLevelCells = ({
  row,
  visibleLevels,
}: {
  row: Pick<ExtractedProductVariant, 'iso1' | 'iso2' | 'iso3' | 'iso4'>
  visibleLevels: Set<OptionalIsoLevel>
}) => (
  <>
    {visibleLevels.has(1) && <Table.DataCell>{row.iso1}</Table.DataCell>}
    {visibleLevels.has(2) && <Table.DataCell>{row.iso2}</Table.DataCell>}
    {visibleLevels.has(3) && <Table.DataCell>{row.iso3}</Table.DataCell>}
    <Table.DataCell>{row.iso4}</Table.DataCell>
  </>
)

export const Iso22LevelHeaders = ({ visibleLevels }: { visibleLevels: Set<OptionalIsoLevel> }) => (
  <>
    {visibleLevels.has(1) && <Table.HeaderCell scope="col">v22 - nivå 1</Table.HeaderCell>}
    {visibleLevels.has(2) && <Table.HeaderCell scope="col">v22 - nivå 2</Table.HeaderCell>}
    {visibleLevels.has(3) && <Table.HeaderCell scope="col">v22 - nivå 3</Table.HeaderCell>}
    <Table.HeaderCell scope="col">v22 - nivå 4</Table.HeaderCell>
  </>
)

export const Iso22LevelCells = ({
  row,
  visibleLevels,
  existingIso22Codes,
}: {
  row: Pick<ExtractedProductVariant, 'iso4' | 'iso22Lvl1' | 'iso22Lvl2' | 'iso22Lvl3' | 'iso22Lvl4'>
  visibleLevels: Set<OptionalIsoLevel>
  existingIso22Codes?: ReadonlySet<string>
}) => {
  const renderCode = (value: string) => {
    if (!existingIso22Codes || !value) return value
    return (
      <HStack gap="space-4">
        {value.split(',').map((item) => {
          const code = item.replace(/\s/g, '')
          return existingIso22Codes.has(code) ? (
            <span key={code}>{code}</span>
          ) : (
            <HStack key={code} gap="space-4" align="center">
              <span>{code}</span>
              <Tag variant="warning" size="small" title={`ISO ${code} finnes ikke som v22-kategori og må opprettes.`}>
                Kategori mangler
              </Tag>
            </HStack>
          )
        })}
      </HStack>
    )
  }
  return (
    <>
      {visibleLevels.has(1) && <Table.DataCell>{renderCode(row.iso22Lvl1)}</Table.DataCell>}
      {visibleLevels.has(2) && <Table.DataCell>{renderCode(row.iso22Lvl2)}</Table.DataCell>}
      {visibleLevels.has(3) && <Table.DataCell>{renderCode(row.iso22Lvl3)}</Table.DataCell>}
      <Table.DataCell>
        {existingIso22Codes && row.iso4.replace(/\s/g, '').length === 8 ? (
          row.iso22Lvl4 ? (
            renderCode(row.iso22Lvl4)
          ) : (
            <Tag variant="warning" size="small">
              Kategori mangler
            </Tag>
          )
        ) : (
          renderCode(row.iso22Lvl4)
        )}
      </Table.DataCell>
    </>
  )
}

export const MappingTypes = ({ types, mappingAvailable }: { types: IsoMapEnum[]; mappingAvailable: boolean }) => (
  <HStack gap="space-4" wrap>
    {!mappingAvailable ? (
      <Tag variant="neutral" size="small">
        Ikke tilgjengelig
      </Tag>
    ) : types.length > 0 ? (
      types.map((type) => (
        <Tag key={type} variant={type === 'SAME' ? 'success' : 'neutral'} size="small">
          {ISO_MAP_LABELS[type]}
        </Tag>
      ))
    ) : (
      <Tag variant="neutral" size="small">
        Mangler kobling
      </Tag>
    )}
  </HStack>
)

export const MappingVerification = ({ verified }: { verified: boolean | null }) => {
  if (verified === null) {
    return (
      <Tag variant="neutral" size="small">
        Ikke tilgjengelig
      </Tag>
    )
  }
  return (
    <Tag variant={verified ? 'success' : 'warning'} size="small">
      {verified ? 'Verifisert' : 'Ikke verifisert'}
    </Tag>
  )
}

export const AksjonHeader = () => <Table.HeaderCell scope="col">Aksjon</Table.HeaderCell>

export const AksjonCell = ({
  menuLabel,
  mappingIds,
  mappingVerified,
  mappingAvailable,
  seriesId,
  isoCode,
  verificationReady,
  mappingActionsAvailable,
  iso16CategoryExists,
  creationContext,
  busy,
  onRequestVerify,
  onMoveIsoCode,
  onCreateCategory,
  onCopyV16ToV22,
  editMappings = [],
  onCreateMapping,
  onEditMapping,
  onDeleteMapping,
  editTargets = [],
  onEditCategory,
}: {
  // Skiller radmenyene fra hverandre for skjermleser, f.eks. "Rad-meny for ISO 18090301".
  menuLabel?: string
  mappingIds: string[]
  mappingVerified: boolean | null
  mappingAvailable: boolean
  seriesId?: string
  isoCode?: string
  verificationReady: boolean
  mappingActionsAvailable: boolean
  iso16CategoryExists: boolean
  creationContext?: { parentIsoCode: string; parentIsoTitle?: string; mappingIds: string[]; targetIsoCode?: string }
  busy?: boolean
  onRequestVerify?: (mappingIds: string[], verified: boolean, context: { seriesId?: string; isoCode?: string }) => void
  // mappingId er satt når raden gjelder én bestemt mapping, slik at oversikten vet hvilket mål som gjelder.
  onMoveIsoCode?: (isoCode: string, mappingId?: string) => void
  onCreateCategory?: (context: {
    parentIsoCode: string
    parentIsoTitle?: string
    mappingIds: string[]
    targetIsoCode?: string
  }) => void
  onCopyV16ToV22?: (
    context: {
      parentIsoCode: string
      parentIsoTitle?: string
      mappingIds: string[]
      targetIsoCode?: string
    },
    isoCode: string
  ) => void
  editMappings?: { id: string; code16: string; code22?: string | null; verified?: boolean }[]
  onCreateMapping?: (isoCode: string) => void
  onEditMapping?: (mappingId: string) => void
  onDeleteMapping?: (mappingId: string) => void
  editTargets?: { code: string; locked: boolean }[]
  onEditCategory?: (code: string) => void
}) => {
  // Rader uten v16-kode ("Ny klasse") kan ikke verifiseres: backend (IsoMapAdminController.updateIsoMap)
  // krever code16 og feiler med 500 når den er null.
  const canVerify = mappingAvailable && mappingIds.length > 0 && !!isoCode && !!onRequestVerify
  const verifyBlocked = !mappingVerified && !verificationReady
  const canMoveIsoCode = !!isoCode && !!onMoveIsoCode
  const openOverview = () => onMoveIsoCode?.(isoCode as string, mappingIds.length === 1 ? mappingIds[0] : undefined)
  const canCreateCategory = mappingAvailable && mappingVerified === false && !!creationContext && !!onCreateCategory
  const normalizedIsoCode = isoCode?.replace(/\s/g, '')
  const mappingInformationComplete =
    mappingIds.length === 0 || mappingIds.every((id) => editMappings.some((mapping) => mapping.id === id))
  const canCreateMapping =
    mappingActionsAvailable &&
    iso16CategoryExists &&
    !!normalizedIsoCode &&
    mappingInformationComplete &&
    !!onCreateMapping
  const canEditMapping = mappingActionsAvailable && editMappings.length > 0 && !!onEditMapping
  const deletableMappings = editMappings.filter(
    (mapping) => mapping.verified === false && !!mapping.code16 && !!mapping.code22
  )
  const canDeleteMapping = mappingActionsAvailable && !!onDeleteMapping && deletableMappings.length > 0

  if (
    !canVerify &&
    !canMoveIsoCode &&
    !canCreateCategory &&
    !canCreateMapping &&
    !canEditMapping &&
    !canDeleteMapping &&
    !editTargets.length
  )
    return <Table.DataCell />

  return (
    <Table.DataCell>
      <ActionMenu>
        <ActionMenu.Trigger>
          <Button
            variant="tertiary"
            icon={<MenuElipsisVerticalCircleIcon aria-hidden />}
            size="small"
            aria-label={menuLabel ? `Rad-meny for ${menuLabel}` : 'Rad-meny'}
            loading={busy}
          />
        </ActionMenu.Trigger>
        <ActionMenu.Content>
          {canVerify && (
            <ActionMenu.Item
              disabled={verifyBlocked}
              onSelect={() => onRequestVerify?.(mappingIds, !mappingVerified, { seriesId, isoCode })}
            >
              {mappingVerified
                ? 'Fjern verifisering'
                : verifyBlocked
                  ? 'Verifiser (opprett v22-kategori først)'
                  : 'Verifiser'}
            </ActionMenu.Item>
          )}
          {canMoveIsoCode && <ActionMenu.Item onSelect={openOverview}>Vis oversikt</ActionMenu.Item>}
          {canCreateMapping && (
            <ActionMenu.Item onSelect={() => isoCode && onCreateMapping?.(isoCode)}>
              {`Legg til ny mapping for ISO ${normalizedIsoCode}`}
            </ActionMenu.Item>
          )}
          {canEditMapping &&
            editMappings.map(({ id, code16 }) => (
              <ActionMenu.Item key={id} onSelect={() => onEditMapping?.(id)}>
                {`Endre mapping for ISO ${code16}`}
              </ActionMenu.Item>
            ))}
          {canDeleteMapping &&
            deletableMappings.map(({ id, code16, code22 }) => (
              <ActionMenu.Item key={`delete-${id}`} variant="danger" onSelect={() => onDeleteMapping?.(id)}>
                {`Fjern mapping fra ISO ${code16} til ISO ${code22}`}
              </ActionMenu.Item>
            ))}
          {canCreateCategory && (
            <ActionMenu.Item onSelect={() => creationContext && onCreateCategory?.(creationContext)}>
              Opprett ny ISO v22-kategori (nivå {creationContext!.parentIsoCode.length / 2 + 1})
            </ActionMenu.Item>
          )}
          {canCreateCategory &&
            creationContext &&
            !!isoCode &&
            isoCode.length >= creationContext.parentIsoCode.length + 2 &&
            onCopyV16ToV22 && (
              <ActionMenu.Item onSelect={() => onCopyV16ToV22(creationContext, isoCode)}>
                Kopier v16 til v22 (nivå {creationContext.parentIsoCode.length / 2 + 1})
              </ActionMenu.Item>
            )}
          {onEditCategory &&
            editTargets.map(({ code, locked }) => (
              <ActionMenu.Item key={code} disabled={locked} onSelect={() => onEditCategory(code)}>
                {`Endre ISO v22-kategori ${code}${locked ? ' (fjern verifisering først)' : ''}`}
              </ActionMenu.Item>
            ))}
        </ActionMenu.Content>
      </ActionMenu>
    </Table.DataCell>
  )
}
