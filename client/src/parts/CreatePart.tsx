import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { draftNewPart } from 'api/PartApi'
import FormBox from 'felleskomponenter/FormBox'
import IsoComboboxProvider from 'products/iso-combobox/IsoComboboxProvider'
import { isoCategoryFields, useIsoVersion } from 'utils/iso-version'
import { useAuthStore } from 'utils/store/useAuthStore'
import { useErrorStore } from 'utils/store/useErrorStore'
import { useActiveIsoCategories, useSuppliers } from 'utils/swr-hooks'
import { PartDraftWithDTO } from 'utils/types/response-types'

import { PackageIcon } from '@navikt/aksel-icons'
import { Box, Button, HStack, Radio, RadioGroup, TextField, UNSAFE_Combobox, VStack } from '@navikt/ds-react'

type Error = {
  titleErrorMessage?: string | undefined
  isoCodeErrorMessage?: string | undefined
  supplierErrorMessage?: string | undefined
  hmsNrErrorMessage?: string | undefined
  levArtNrErrorMessage?: string | undefined
}

export default function CreatePart() {
  const { setGlobalError } = useErrorStore()
  const { isoCategories } = useActiveIsoCategories()
  const isoVersion = useIsoVersion()
  const navigate = useNavigate()
  const [title, setTitle] = useState<string>('')
  const [levArtNr, setLevArtNr] = useState<string>('')
  const [hmsArtNr, setHmsArtNr] = useState<string | null>(null)
  const [isoCategory, setIsoCategory] = useState<string>('')
  const [partType, setPartType] = useState<string>('sparePart')
  const [fieldError, setFieldError] = useState<Error | undefined>(undefined)
  const uniqueIsoCodes = isoCategories?.filter(
    (cat) => cat.isoCode && cat.isoCode.length === 6 && /9[0-6]$/.test(cat.isoCode)
  )
  const isoCodesAndTitles = uniqueIsoCodes?.map((cat) => cat.isoTitle + ' - ' + cat.isoCode).sort()
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  useEffect(() => {
    setIsoCategory('')
    setSelectedOptions([])
  }, [isoVersion])

  const [supplier, setSupplier] = useState<string>('')

  const { loggedInUser } = useAuthStore()

  const { suppliers } = useSuppliers(loggedInUser?.isAdminOrHmsUser || false)

  const validateFields = () => {
    const titleError = !title || title === ''
    const isoError = !isoCategory || isoCategory === ''
    const supplierError = !supplier || supplier === ''
    const hmsNrError = loggedInUser?.isAdminOrHmsUser === true && !hmsArtNr?.trim()
    const levArtNrError = !levArtNr || levArtNr === ''
    setFieldError({
      titleErrorMessage: titleError ? 'Du må skrive en tittel' : undefined,
      isoCodeErrorMessage: isoError ? 'Du må velge en iso-kategori' : undefined,
      supplierErrorMessage: supplierError ? 'Du må velge en leverandør' : undefined,
      hmsNrErrorMessage: hmsNrError ? 'Du må skrive inn HMS-nr' : undefined,
      levArtNrErrorMessage: levArtNrError ? 'Du må skrive inn Lev-artnr' : undefined,
    })

    return !(titleError || isoError || levArtNrError)
  }

  async function onSubmit() {
    if (validateFields()) {
      if (loggedInUser) {
        let supplierUUID: string | undefined

        if (loggedInUser.isAdmin || loggedInUser.isHmsUser) {
          supplierUUID = suppliers?.find((sup) => sup.name === supplier)?.id
        } else if (loggedInUser.isSupplier) {
          supplierUUID = loggedInUser.supplierId
        }

        if (supplierUUID) {
          const newPart: PartDraftWithDTO = {
            title: title,
            ...isoCategoryFields(handleSetFormValueIso(isoCategory), isoVersion),
            accessory: partType === 'accessory',
            sparePart: partType === 'sparePart',
            supplierId: supplierUUID,
            levArtNr: levArtNr,
            hmsArtNr: hmsArtNr,
          }

          draftNewPart(newPart, supplierUUID)
            .then((newPart) => {
              navigate(`/del/${newPart.id}`)
            })
            .catch((error) => {
              if (error?.errorDetail?.includes('supplier_id_supplier_ref')) {
                setFieldError({
                  ...fieldError,
                  levArtNrErrorMessage: 'En del med dette lev.artnummeret er allerede registrert på leverandøren',
                })
              } else {
                setGlobalError(error)
              }
            })
        } else {
          setFieldError({
            ...fieldError,
            supplierErrorMessage: 'Leverandør-ID kunne ikke bestemmes',
          })
        }
      }
    }
  }

  const handleSetFormValueIso = (value: string) => {
    const parts = value.split('-')
    return parts[parts.length - 1].replace(/\s/g, '') // Remove spaces
  }

  const onToggleSelected = (option: string, isSelected: boolean) => {
    if (isSelected) {
      setIsoCategory(option)
      setSelectedOptions([option])
    } else {
      setIsoCategory('')
      setSelectedOptions([])
    }
  }

  const onToggleSelectedSupplier = (option: string, isSelected: boolean) => {
    if (isSelected) {
      setSupplier(option)
    } else {
      setSupplier('')
    }
  }

  return (
    <FormBox title="Opprett ny del" icon={<PackageIcon />}>
      <VStack gap="space-16">
        <RadioGroup legend="" onChange={setPartType} value={partType}>
          <Radio
            value="sparePart"
            description="Del som ikke endrer produktets funksjon, men som erstatter en utslitt eller ødelagt del som produktet opprinnelig består av."
          >
            Reservedel
          </Radio>
          <Radio
            value="accessory"
            description="Del som endrer produktets funksjon eller egenskaper, og som kan monteres på eller erstatte en del av produktet."
          >
            Tilbehør
          </Radio>
        </RadioGroup>
        <TextField
          label="Delens navn"
          description="Delens navn må inneholde navn på hjelpemiddelet det passer til."
          id="productName"
          name="productName"
          type="text"
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => setFieldError({ ...fieldError, titleErrorMessage: undefined })}
          onFocus={() => setFieldError({ ...fieldError, titleErrorMessage: undefined })}
          error={fieldError?.titleErrorMessage ?? ''}
        />
        {loggedInUser && loggedInUser.isAdminOrHmsUser && (
          <TextField
            label="Hms-nr"
            id="hmsNr"
            name="hmsNr"
            type="text"
            onChange={(event) => setHmsArtNr(event.target.value)}
            onBlur={() => setFieldError({ ...fieldError, hmsNrErrorMessage: undefined })}
            onFocus={() => setFieldError({ ...fieldError, hmsNrErrorMessage: undefined })}
            error={!hmsArtNr ? 'HMS-nr mangler. Du kan fortsatt opprette delen.' : ''}
          />
        )}
        <TextField
          label="Lev-artnr"
          id="levArtNr"
          name="levArtNr"
          type="text"
          onChange={(event) => setLevArtNr(event.target.value)}
          onBlur={() => setFieldError({ ...fieldError, levArtNrErrorMessage: undefined })}
          onFocus={() => setFieldError({ ...fieldError, levArtNrErrorMessage: undefined })}
          error={
            !levArtNr ? 'Du må skrive inn Lev-artnr for å opprette delen.' : (fieldError?.levArtNrErrorMessage ?? '')
          }
        />
        <IsoComboboxProvider
          label="ISO-kategori"
          description={'Søk etter ISO-kategori delen passer best inn i'}
          selectedOptions={selectedOptions}
          options={isoCodesAndTitles || []}
          onToggleSelected={onToggleSelected}
          onBlur={() => setFieldError({ ...fieldError, isoCodeErrorMessage: undefined })}
          onFocus={() => setFieldError({ ...fieldError, isoCodeErrorMessage: undefined })}
          error={fieldError?.isoCodeErrorMessage ?? ''}
          maxSelected={{ limit: 1 }}
        />
        {loggedInUser && loggedInUser.isAdminOrHmsUser && suppliers && (
          <Box asChild style={{ maxWidth: '475px' }}>
            <UNSAFE_Combobox
              label="Leverandør"
              onToggleSelected={onToggleSelectedSupplier}
              onBlur={() => setFieldError({ ...fieldError, supplierErrorMessage: undefined })}
              onFocus={() => setFieldError({ ...fieldError, supplierErrorMessage: undefined })}
              options={suppliers?.map((supplier) => supplier.name) || []}
              error={fieldError?.supplierErrorMessage ?? ''}
            />
          </Box>
        )}

        <HStack gap="space-8">
          <Button type="reset" variant="secondary" size="medium" onClick={() => window.history.back()}>
            Avbryt
          </Button>
          <Button type="submit" size="medium" onClick={onSubmit}>
            Opprett
          </Button>
        </HStack>
      </VStack>
    </FormBox>
  )
}
