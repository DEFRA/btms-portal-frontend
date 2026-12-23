import { paths, queryStringParams } from './route-constants.js'
import { getRelatedImportDeclarations, getResourceEvents } from '../services/imports-data-api-client.js'
import { countNoMatchItems, extractDocumentReferenceId, mapCustomsDeclarations } from '../models/customs-declarations.js'
import { mapPreNotifications } from '../models/pre-notifications.js'
import { mapTracesCheds } from '../models/traces-cheds.js'
import { createRouteConfig } from './search-result-common.js'
import { searchKeys } from '../services/search-patterns.js'
import { mapResourceEvents } from '../models/resource-events.js'
import { createLogger } from '../utils/logger.js'
import { config } from '../config/config.js'
import { isInFeatureGroup } from '../auth/check-groups.js'
import { APP_SCOPES, AUTH_FEATURES } from '../auth/auth-constants.js'
import { DECISION_MODE, IUUDocumentCodes } from '../models/model-constants.js'
import { mapFisNotifications } from '../models/fis-notifications.js'

const NANOSECOND_PRECISION = 7

const logger = createLogger()

const searchTermValidator = (key, pattern, value) => {
  return key !== searchKeys.GMR_ID && pattern.test(value)
}

function getNanosecondsAsNumber(nanosecondDate) {
  let nanosecondPart = 0

  if (nanosecondDate.includes('.')) {
    nanosecondPart = nanosecondDate.split('.')[1]

    if (nanosecondPart.includes('Z')) {
      nanosecondPart = nanosecondPart.split('Z')[0]
    }

    nanosecondPart = nanosecondPart.padEnd(NANOSECOND_PRECISION, '0')
  }

  return Number(nanosecondPart)
}

const sortCreatedDescending = (a, b) => {
  if (a.created === undefined && b.created === undefined) { return 0 }

  if (a.created === undefined) { return 1 }

  if (b.created === undefined) { return -1 }

  const aCreatedTime = new Date(a.created).getTime()
  const bCreatedTime = new Date(b.created).getTime()

  // getTime is only accurate to milliseconds. If getTime values are the same, try order by just the nanoseconds part as a number
  if (aCreatedTime === bCreatedTime) {
    const aCreatedNanoseconds = getNanosecondsAsNumber(a.created)
    const bCreatedNanoseconds = getNanosecondsAsNumber(b.created)

    return bCreatedNanoseconds - aCreatedNanoseconds
  }

  return bCreatedTime - aCreatedTime
}

const dedupeEvents = (events) => [...new Map(events.map(event => [JSON.stringify(event), event])).values()]

const getQuantityManagementEvents = async (declarationChedGroups, declaration) => {
  const quantityManagementEvents = []

  for (const chedGroup of declarationChedGroups) {
    const chedReservationEvents = await getResourceEvents(`${chedGroup.chedRef}_${declaration.movementReferenceNumber}`) // NOSONAR - S9382: fetch inside loop is intentional
    quantityManagementEvents.push(...mapResourceEvents(undefined, chedGroup.chedRef, chedReservationEvents))
  }

  return quantityManagementEvents
}

const getIuuReferences = (declaration) =>
  [...new Set(
    declaration.commodities
      .flatMap(commodity => commodity.documents ?? [])
      .filter(document => IUUDocumentCodes.includes(document.documentCode))
      .map(document => document.documentReference)
      .filter(Boolean)
  )]

const getFisNotificationEvents = async (declaration) => {
  const fisNotificationEvents = []

  for (const iuuReference of getIuuReferences(declaration)) {
    try {
      const iuuResourceEvents = await getResourceEvents(iuuReference) // NOSONAR - S9382: fetch inside loop is intentional
      fisNotificationEvents.push(...mapResourceEvents(declaration.movementReferenceNumber, undefined, iuuResourceEvents))
    } catch (error) {
      logger.warn(`Unable to retrieve FIS notification resource events for ${iuuReference}. ERROR: ${error.message}`)
    }
  }

  return fisNotificationEvents
}

const getEventsFromCustomsDeclarations = async (customsDeclarations, chedGroups, showQuantityStatus, showFisNotifications) => {
  const customsDeclarationEvents = []

  for (const declaration of customsDeclarations) {
    try {
      const declarationResourceEvents = await getResourceEvents(declaration.movementReferenceNumber) // NOSONAR - S9382: serial fetch is intentional; per-item error handling relies on iteration order
      const declarationTimelineEvents = mapResourceEvents(declaration.movementReferenceNumber, undefined, declarationResourceEvents)

      const declarationChedGroups = chedGroups.filter(chedEvent =>
        declaration?.commodities?.some(commodity =>
          commodity.documents?.some(document =>
            extractDocumentReferenceId(document.documentReference?.toUpperCase()) === extractDocumentReferenceId(chedEvent.chedRef.toUpperCase()))))
      const declarationChedEvents = declarationChedGroups.flatMap(({ timelineEvents }) => timelineEvents)

      const quantityManagementEvents = showQuantityStatus ? await getQuantityManagementEvents(declarationChedGroups, declaration) : []

      const fisNotificationEvents = showFisNotifications ? await getFisNotificationEvents(declaration) : []

      const mrnEvents = dedupeEvents(declarationTimelineEvents
        .concat(declarationChedEvents)
        .concat(quantityManagementEvents)
        .concat(fisNotificationEvents))
        .sort(sortCreatedDescending)

      customsDeclarationEvents.push({
        mrn: declaration.movementReferenceNumber,
        timelineEvents: mrnEvents
      })
    } catch (error) {
      logger.warn(`Unable to retrieve and map timeline resource events for MRN ${declaration.movementReferenceNumber}. ERROR: ${error.message}`)

      customsDeclarationEvents.push({
        mrn: declaration.movementReferenceNumber,
        timelineEvents: []
      })
    }
  }

  return customsDeclarationEvents
}

const getTimelineEvents = async (referenceNumbers) => {
  const timelineGroups = []

  for (const referenceNumber of referenceNumbers) {
    try {
      const resourceEvents = await getResourceEvents(referenceNumber) // NOSONAR - S9382: serial fetch is intentional; per-item error handling relies on iteration order

      timelineGroups.push({
        chedRef: referenceNumber,
        timelineEvents: mapResourceEvents(undefined, referenceNumber, resourceEvents).sort(sortCreatedDescending)
      })
    } catch (error) {
      logger.warn(`Unable to retrieve and map timeline resource events for ${referenceNumber}. ERROR: ${error.message}`)

      timelineGroups.push({
        chedRef: referenceNumber,
        timelineEvents: []
      })
    }
  }

  return timelineGroups
}

const getAllEvents = async (customsDeclarations, preNotifications, tracesCheds, showQuantityStatus, showFisNotifications) => {
  const ipaffsChedGroups = await getTimelineEvents(preNotifications.map(({ referenceNumber }) => referenceNumber))
  const tracesChedGroups = await getTimelineEvents(tracesCheds.map(({ reference }) => reference))
  const chedGroups = ipaffsChedGroups.concat(tracesChedGroups)

  if (customsDeclarations.length === 0) {
    return chedGroups
  }

  return getEventsFromCustomsDeclarations(customsDeclarations, chedGroups, showQuantityStatus, showFisNotifications)
}

const includesInternalDecisionCodes = (customsDeclarations, codes) => {
  return customsDeclarations.some(declaration => {
    return declaration.clearanceDecision?.results?.some(result => {
      return result.mode === DECISION_MODE.PASSIVE && codes.includes(result.internalDecisionCode)
    })
  })
}

const hasEmptyResults = (searchResults, showFisNotifications) => {
  return searchResults.customsDeclarations.length === 0 &&
    searchResults.importPreNotifications.length === 0 &&
    searchResults.cheds?.length <= 0 &&
    (!showFisNotifications || !searchResults.iuus?.length)
}

export const searchResult = createRouteConfig(searchTermValidator, paths.SEARCH_RESULT, async (request, h) => {
  const searchTerm = request.query[queryStringParams.SEARCH_TERM].trim().toUpperCase()
  const showTracesCheds = config.get('isTracesChedsEnabled')
  const showQuantityStatus = config.get('isQuantityStatusEnabled')
  const showFisNotifications = config.get('isFisNotificationsEnabled')
  const searchResults = await getRelatedImportDeclarations(request.pre.searchQuery)

  if (hasEmptyResults(searchResults, showFisNotifications)) {
    request.yar.flash('searchError', {
      searchTerm,
      isValid: false,
      errorCode: 'SEARCH_TERM_NOT_FOUND'
    })

    return h.redirect(paths.SEARCH).takeover()
  }

  const customsDeclarations = mapCustomsDeclarations(searchResults, searchTerm)
  const preNotifications = mapPreNotifications(searchResults, searchTerm)
  const tracesCheds = showTracesCheds ? mapTracesCheds(searchResults, searchTerm) : []
  const timelineEvents = await getAllEvents(customsDeclarations, preNotifications, tracesCheds, showQuantityStatus, showFisNotifications)
  const fisNotifications = showFisNotifications ? mapFisNotifications(searchResults, searchTerm) : []

  const showLevelNoMatchBanner = isInFeatureGroup(AUTH_FEATURES.LEVEL_NO_MATCH_SEARCH_RESULTS, request.auth.credentials.scope)
  const showLevel2NoMatchText = showLevelNoMatchBanner && includesInternalDecisionCodes(searchResults.customsDeclarations, ['E20'])
  const showLevel3NoMatchText = showLevelNoMatchBanner && includesInternalDecisionCodes(searchResults.customsDeclarations, ['E30', 'E31'])
  const showLevelsResultTab = showLevel2NoMatchText || showLevel3NoMatchText

  const isAdminUser = Boolean(request.auth.credentials.scope?.includes(APP_SCOPES.ADMIN))
  const noMatchItemCount = countNoMatchItems(searchResults.customsDeclarations)
  const showNoMatchesTab = isAdminUser && noMatchItemCount > 0

  const viewModel = {
    resultsPage: true,
    searchTerm,
    customsDeclarations,
    preNotifications,
    tracesCheds,
    timelineEvents,
    showLevel2NoMatchText,
    showLevel3NoMatchText,
    showLevelsResultTab,
    showNoMatchesTab,
    noMatchItemCount,
    showTracesCheds,
    showQuantityStatus,
    showFisNotifications,
    fisNotifications
  }

  return h.view('search-result', viewModel)
})
