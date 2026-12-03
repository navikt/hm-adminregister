import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchHiddenParts, hidePart, unhidePart } from 'api/PartApi'
import ConfirmModal from 'felleskomponenter/ConfirmModal'
import { toReadableDateString } from 'utils/date-util'
import {
  isWithinNextDays,
  useCountSeriesToApprove,
  useExpiringAgreements,
  useNews,
  usePartsMissingHmsArtNr,
} from 'utils/swr-hooks'
import { HiddenPart } from 'utils/types/response-types'

import { ClockDashedIcon } from '@navikt/aksel-icons'
import {
  Alert,
  BodyShort,
  Box,
  Button,
  ExpansionCard,
  HStack,
  Heading,
  InfoCard,
  InlineMessage,
  Loader,
  VStack,
} from '@navikt/ds-react'

import StatPanel from './StatPanel'
import styles from './AdminDashboard.module.scss'

const ExpiringAgreementsSection = () => {
  const { data, isLoading, error } = useExpiringAgreements()
  const agreements = data?.content.slice(0, 5) ?? []
  const hasMoreThanFiveAgreements =
    data !== undefined && 'totalSize' in data && typeof data.totalSize === 'number' && data.totalSize > 5

  if (!isLoading && !error && agreements.length === 0) return null

  return (
    <InfoCard data-color="danger" as="section" aria-labelledby="expiring-agreements-heading">
      <InfoCard.Header icon={<ClockDashedIcon aria-hidden="true" />}>
        <InfoCard.Title as="h2" id="expiring-agreements-heading">
          Avtaler som utløper innen 14 dager
        </InfoCard.Title>
      </InfoCard.Header>
      <InfoCard.Content>
        {isLoading ? (
          <HStack gap="space-2" align="center" role="status" aria-busy="true">
            <Loader size="small" title="Laster avtaler som utløper" />
            <BodyShort>Henter avtaler som utløper …</BodyShort>
          </HStack>
        ) : error ? (
          <InlineMessage status="error" role="alert">
            Kunne ikke hente avtalene. Last siden på nytt eller prøv igjen senere.
          </InlineMessage>
        ) : (
          <VStack gap="space-2">
            {hasMoreThanFiveAgreements && <BodyShort size="small">Viser de fem avtalene som utløper først.</BodyShort>}
            <ul style={{ margin: 0, paddingInlineStart: '1.5rem' }}>
              {agreements.map((agreement) => (
                <li key={agreement.id}>
                  <HStack gap="space-8" align="start" justify="space-between" wrap>
                    <VStack gap="space-2">
                      <BodyShort>
                        <Link to={`/rammeavtaler/${agreement.id}`}>{agreement.title}</Link>
                      </BodyShort>
                    </VStack>
                    <BodyShort size="small">Utløper {toReadableDateString(agreement.expired)}</BodyShort>
                  </HStack>
                </li>
              ))}
            </ul>
          </VStack>
        )}
      </InfoCard.Content>
    </InfoCard>
  )
}

const AdminDashboard = () => {
  const { count: approveCount, isLoading: approveLoading, error: approveError } = useCountSeriesToApprove()
  const {
    count: partsWithoutHmsNr,
    isLoading: partsLoading,
    error: partsError,
    data: partsData,
    mutate: mutatePartsData,
  } = usePartsMissingHmsArtNr()
  const {
    data: newsPage,
    isLoading: newsLoading,
    error: newsError,
  } = useNews()
  const expiredNews = newsPage?.content.filter((news) => isWithinNextDays(news.publishedTo, 7))

  const [hidingIds, setHidingIds] = useState<string[]>([])
  const [hideError, setHideError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [partIdToHide, setPartIdToHide] = useState<string | null>(null)

  const [showHidden, setShowHidden] = useState(false)
  const [hiddenParts, setHiddenParts] = useState<HiddenPart[]>([])
  const [loadingHidden, setLoadingHidden] = useState(false)
  const [hiddenError, setHiddenError] = useState<string | null>(null)
  const [unhidingIds, setUnhidingIds] = useState<string[]>([])

  const hiddenPartRows = hiddenParts.map((hp) => ({
    id: hp.productId,
    articleName: hp.product?.articleName,
    supplierRef: hp.product?.supplierRef,
    supplierName:
      hp.product && 'supplierName' in hp.product ? (hp.product as { supplierName?: string }).supplierName : undefined,
  }))

  const loadHiddenParts = async () => {
    setLoadingHidden(true)
    setHiddenError(null)
    try {
      const data = await fetchHiddenParts()
      setHiddenParts(data)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Kunne ikke hente skjulte deler'
      setHiddenError(msg)
    } finally {
      setLoadingHidden(false)
    }
  }

  useEffect(() => {
    if (showHidden) {
      loadHiddenParts()
    }
  }, [showHidden])

  const handleHidePart = async (id: string) => {
    setHidingIds((prev) => [...prev, id])
    setHideError(null)

    hidePart(id)
      .then(() => {
        mutatePartsData()
        loadHiddenParts()
      })
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : 'Ukjent feil ved skjuling av del'
        setHideError(msg)
      })
      .finally(() => {
        setHidingIds((prev) => prev.filter((hid) => hid !== id))
      })
  }

  const handleUnhidePart = async (id: string) => {
    setUnhidingIds((prev) => [...prev, id])
    setHiddenError(null)
    try {
      await unhidePart(id)
      await loadHiddenParts()
      mutatePartsData()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Ukjent feil ved visning av del'
      setHiddenError(msg)
    } finally {
      setUnhidingIds((prev) => prev.filter((hid) => hid !== id))
    }
  }

  interface PartRow {
    id: string
    articleName?: string
    supplierRef?: string
    supplierName?: string
  }

  const PartTable = ({
    parts,
    showHideAction,
    actionLabel,
    actionVariant,
    loadingIds,
    onAction,
    emptyText,
  }: {
    parts: PartRow[]
    showHideAction?: boolean
    actionLabel?: string
    actionVariant?: 'danger' | 'primary' | 'secondary'
    loadingIds?: string[]
    onAction?: (id: string) => void
    emptyText: string
  }) => {
    if (!parts.length) return <BodyShort size="small">{emptyText}</BodyShort>
    return (
      <Box style={{ overflowX: 'auto', width: '100%' }}>
        <Box as="table" width="100%" style={{ borderCollapse: 'collapse', tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '0.5rem', width: '80%' }}>Navn</th>
              <th style={{ textAlign: 'left', padding: '0.5rem', width: '20%' }}>Levart. nr</th>
              {showHideAction && <th style={{ textAlign: 'right', padding: '0.5rem', width: '11rem' }} />}
            </tr>
          </thead>
          <tbody>
            {parts.map((part) => (
              <tr key={part.id} className={styles.partRow}>
                <td style={{ padding: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <Link to={`/del/${part.id}`} title={part.articleName || `Del ${part.id}`}>
                    {part.articleName || `Del ${part.id}`}
                  </Link>
                </td>
                <td style={{ padding: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {part.supplierRef || '-'}
                </td>
                {showHideAction && (
                  <td style={{ padding: '0.5rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <Button
                      size="xsmall"
                      variant={actionVariant}
                      loading={loadingIds?.includes(part.id)}
                      onClick={() => onAction && onAction(part.id)}
                    >
                      {actionLabel}
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
    )
  }

  return (
    <>
      <ConfirmModal
        title="Er du sikker på at du vil skjule delen fra listen?"
        confirmButtonText="Skjul"
        onClick={() => {
          if (partIdToHide) {
            handleHidePart(partIdToHide)
            setPartIdToHide(null)
            setIsModalOpen(false)
          }
        }}
        onClose={() => {
          setIsModalOpen(false)
        }}
        isModalOpen={isModalOpen}
      />
      <main className="show-menu">
        <VStack gap="space-8" style={{ maxWidth: '75rem' }}>
          <Heading level="1" size="large" spacing>
            Oversikt
          </Heading>
          <ExpiringAgreementsSection />
          {(approveError || partsError || newsError) && (
            <Alert variant="error">Kunne ikke hente alle tall. Last siden på nytt eller prøv senere.</Alert>
          )}
          <HStack gap="space-48" wrap>
            <StatPanel
              title="Produkter klare for godkjenning"
              value={approveCount}
              loading={approveLoading}
              helpText="Antall serier som venter på godkjenning."
            >
              <Box>
                <Button as={Link} to="/til-godkjenning" size="small" variant="secondary">
                  Gå til oversikt
                </Button>
              </Box>
            </StatPanel>
            <StatPanel
              title="Nyheter som utløper innen 7 dager"
              value={expiredNews?.length}
              loading={newsLoading}
              warning={
                (expiredNews?.length ?? 0) > 0 ? 'Vurder å forlenge eller oppdatere nyhetene.' : undefined
              }
            >
              {newsError && <Alert variant="error">Kunne ikke hente nyheter som utloper snart.</Alert>}
              {!newsLoading && !newsError && (
                <VStack gap="space-1">
                  {expiredNews && expiredNews.length > 0 ? (
                    expiredNews.map((news) => (
                      <BodyShort size="small" key={news.id}>
                        <Link to={`/nyheter`}>{news.title || `Nyhet ${news.id}`}</Link>
                      </BodyShort>
                    ))
                  ) : (
                    <BodyShort size="small">Ingen nyheter utløper den neste uken.</BodyShort>
                  )}
                </VStack>
              )}
            </StatPanel>
          </HStack>
          <Box width="100%">
            <StatPanel
              title="Deler uten HMS-art.nr"
              value={partsWithoutHmsNr}
              loading={partsLoading}
              helpText="Registrerte deler fra leverandør uten HMS-artikkelnummer."
            >
              {hideError && <Alert variant="error">{hideError}</Alert>}

              {partsData && partsData.length > 0 && (
                <Box>
                  <Heading level="2" size="small" spacing>
                    Første 10 deler uten HMS-art.nr
                  </Heading>
                  <PartTable
                    parts={partsData.slice(0, 10)}
                    showHideAction
                    actionLabel="Skjul fra listen"
                    actionVariant="danger"
                    loadingIds={hidingIds}
                    onAction={(id) => {
                      setPartIdToHide(id)
                      setIsModalOpen(true)
                    }}
                    emptyText="Ingen deler"
                  />
                </Box>
              )}
              {partsData && partsData.length === 0 && !partsLoading && (
                <BodyShort size="small">Ingen deler uten HMS-art.nr</BodyShort>
              )}
              <ExpansionCard
                size="small"
                aria-label="Deler som er skjult fra denne listen"
                onToggle={setShowHidden}
                style={{ marginTop: '40px' }}
              >
                <ExpansionCard.Header>
                  <ExpansionCard.Title size="small">Deler som er skjult fra denne listen</ExpansionCard.Title>
                </ExpansionCard.Header>
                <ExpansionCard.Content>
                  <Box style={{ marginBottom: '1rem' }} aria-busy={loadingHidden}>
                    {hiddenError && <Alert variant="error">{hiddenError}</Alert>}
                    {loadingHidden ? (
                      <Loader size="small" />
                    ) : (
                      <PartTable
                        parts={hiddenPartRows}
                        showHideAction
                        actionLabel="Vis i listen"
                        actionVariant="primary"
                        loadingIds={unhidingIds}
                        onAction={(id) => handleUnhidePart(id)}
                        emptyText="Ingen skjulte deler"
                      />
                    )}
                  </Box>
                </ExpansionCard.Content>
              </ExpansionCard>
            </StatPanel>
          </Box>
        </VStack>
      </main>
    </>
  )
}

export default AdminDashboard
