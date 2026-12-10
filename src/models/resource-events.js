import { getCustomsDeclarationStatus } from './customs-declarations.js'
import { getTracesChedStatus } from './traces-cheds.js'
import { fisNotificationStatus } from './fis-notifications.js'
import {
  checkCodeToAuthorityMapping,
  checkCodeToAuthorityNameMapping,
  checkCodeToDocumentCodeMapping,
  decisionCodeDescriptions,
  internalDecisionCodeDescriptions,
  NO_MATCH_DECISION_CODE,
  QUANTITY_RESERVATION_UNSUCCESSFUL_REASON_DECISION, quantityStatusDescriptions
} from './model-constants.js'
import { createLogger } from '../utils/logger.js'

const logger = createLogger()

export const RESOURCE_TYPE = {
  IMPORT_PRE_NOTIFICATION: 'ImportPreNotification',
  CUSTOMS_DECLARATION: 'CustomsDeclaration',
  PROCESSING_ERROR: 'ProcessingError',
  TRACES_CHED: 'TracesChed',
  CHED_RESERVATION: 'ChedReservation',
  IUU_NOTIFICATION: 'IuuNotification',
  GMR: 'Gmr'
}

const SUB_RESOURCE_TYPE = {
  CLEARANCE_REQUEST: 'ClearanceRequest',
  CLEARANCE_DECISION: 'ClearanceDecision',
  EXTERNAL_ERROR: 'ExternalError',
  FINALISATION: 'Finalisation'
}

const EVENT_SOURCE_DESCRIPTIONS = {
  IPAFFS_TO_BTMS: 'IPAFFS to BTMS',
  CDS_TO_BTMS: 'CDS to BTMS',
  BTMS_TO_CDS: 'BTMS to CDS',
  TRACES_TO_BTMS: 'TRACES to BTMS',
  TRACES_QUANTITY_MANAGEMENT: 'TRACES to BTMS',
  FIS_TO_BTMS: 'FIS to BTMS',
  GVMS_TO_BTMS: 'GVMS to BTMS'
}

const EVENT_SOURCE = {
  IMPORT_PRE_NOTIFICATION: EVENT_SOURCE_DESCRIPTIONS.IPAFFS_TO_BTMS,
  CLEARANCE_REQUEST: EVENT_SOURCE_DESCRIPTIONS.CDS_TO_BTMS,
  DECISION_NOTIFICATION: EVENT_SOURCE_DESCRIPTIONS.BTMS_TO_CDS,
  FINALISATION: EVENT_SOURCE_DESCRIPTIONS.CDS_TO_BTMS,
  CDS_ERROR: EVENT_SOURCE_DESCRIPTIONS.CDS_TO_BTMS,
  PROCESSING_ERROR: EVENT_SOURCE_DESCRIPTIONS.BTMS_TO_CDS,
  TRACES_CHED: EVENT_SOURCE_DESCRIPTIONS.TRACES_TO_BTMS,
  TRACES_QUANTITY_MANAGEMENT: EVENT_SOURCE_DESCRIPTIONS.TRACES_QUANTITY_MANAGEMENT,
  IUU_NOTIFICATION: EVENT_SOURCE_DESCRIPTIONS.FIS_TO_BTMS,
  GMR: EVENT_SOURCE_DESCRIPTIONS.GVMS_TO_BTMS
}

const EVENT_TYPE = {
  BTMS_DECISION: 'BtmsDecision',
  BTMS_ERROR: 'BtmsError',
  CDS_DECISION_REQUEST: 'CdsDecisionRequest',
  CDS_ERROR: 'CdsError',
  CDS_FINALISATION: 'CdsFinalisation',
  CHED: 'Ched',
  QUANTITY_MANAGEMENT: 'QuantityManagement',
  FIS_NOTIFICATION: 'FisNotification',
  GMR: 'Gmr'
}

const DECISION = {
  H01: `Hold - ${decisionCodeDescriptions['H01']}`,
  H02: `Hold - ${decisionCodeDescriptions['H02']}`,
  C01: `Release - ${decisionCodeDescriptions['C01']}`,
  C02: `Release - ${decisionCodeDescriptions['C02']}`,
  C03: `Release - ${decisionCodeDescriptions['C03']}`,
  C05: `Release - ${decisionCodeDescriptions['C05']}`,
  C06: `Release - ${decisionCodeDescriptions['C06']}`,
  C07: `Release - ${decisionCodeDescriptions['C07']}`,
  C08: `Release - ${decisionCodeDescriptions['C08']}`,
  N01: `Refusal - ${decisionCodeDescriptions['N01']}`,
  N02: `Refusal - ${decisionCodeDescriptions['N02']}`,
  N03: `Refusal - ${decisionCodeDescriptions['N03']}`,
  N04: `Refusal - ${decisionCodeDescriptions['N04']}`,
  N05: `Refusal - ${decisionCodeDescriptions['N05']}`,
  N06: `Refusal - ${decisionCodeDescriptions['N06']}`,
  N07: `Refusal - ${decisionCodeDescriptions['N07']}`,
  X00: `${decisionCodeDescriptions['X00']}`,
  E01: `Data Error - ${decisionCodeDescriptions['E01']}`,
  E02: `Data Error - ${decisionCodeDescriptions['E02']}`,
  E03: `Data Error - ${decisionCodeDescriptions['E03']}`
}

const mapChecks = (commodity) => {
  return commodity.checks?.flatMap(check => {
    const docCodes = checkCodeToDocumentCodeMapping[check.checkCode]

    return docCodes.flatMap(docCode => {
      const documents = commodity.documents?.filter(commodityDocument => commodityDocument.documentCode === docCode) || []

      return documents.map(document => {
        return {
          chedReference: document.documentReference,
          checkCode: check.checkCode,
          authority: checkCodeToAuthorityNameMapping[check.checkCode]
            || checkCodeToAuthorityMapping[check.checkCode]
        }
      })
    })
  })
}

const mapClearanceRequestResourceEvent = (resourceMessage) => {
  const commodities = resourceMessage.resource?.clearanceRequest?.commodities?.map(commodity => {
    const checks = mapChecks(commodity)

    return {
      itemNumber: commodity.itemNumber,
      description: commodity.goodsDescription,
      commodityCode: commodity.taricCommodityCode,
      checks
    }
  })

  return {
    eventType: EVENT_TYPE.CDS_DECISION_REQUEST,
    eventTitle: 'CDS clearance request',
    source: EVENT_SOURCE.CLEARANCE_REQUEST,
    externalVersion: resourceMessage.resource?.clearanceRequest?.externalVersion,
    created: resourceMessage.resource?.clearanceRequest?.messageSentAt ?? undefined,
    commodities
  }
}

const mapDecisionNotificationResourceEvent = (resourceMessage) => {
  const commodities = resourceMessage.resource?.clearanceDecision?.items?.map(item => {
    const commodity = resourceMessage.resource?.clearanceRequest?.commodities?.find(clearanceRequestCommodity => clearanceRequestCommodity.itemNumber === item.itemNumber)
    const itemResults = resourceMessage.resource?.clearanceDecision?.results?.filter(result =>
      result.itemNumber === commodity.itemNumber && (result.mode == null || result.mode === 'Active')) || []

    const decisions = itemResults.map(result => {
      let decision = DECISION[result.decisionCode]

      if (result.decisionCode === NO_MATCH_DECISION_CODE && internalDecisionCodeDescriptions[result.internalDecisionCode]) {
        decision = internalDecisionCodeDescriptions[result.internalDecisionCode]
      }

      return {
        chedReference: result.documentReference,
        checkCode: result.checkCode,
        documentCode: result.documentCode,
        authority: checkCodeToAuthorityNameMapping[result.checkCode]
          || checkCodeToAuthorityMapping[result.checkCode],
        decisionCode: result.decisionCode,
        decision
      }
    })

    return {
      itemNumber: item.itemNumber,
      description: commodity?.goodsDescription,
      commodityCode: commodity?.taricCommodityCode,
      decisions
    }
  })

  return {
    eventType: EVENT_TYPE.BTMS_DECISION,
    eventTitle: 'BTMS decision',
    source: EVENT_SOURCE.DECISION_NOTIFICATION,
    status: getCustomsDeclarationStatus(resourceMessage.resource?.finalisation, resourceMessage.resource?.clearanceDecision),
    finalState: resourceMessage.resource?.finalisation?.finalState,
    decisionNumber: resourceMessage.resource?.clearanceDecision?.decisionNumber,
    externalVersionNumber: resourceMessage.resource?.clearanceDecision?.externalVersionNumber,
    created: resourceMessage.resource?.clearanceDecision?.created ?? undefined,
    commodities
  }
}

const mapFinalisationResourceEvent = (resourceMessage) => {
  return {
    eventType: EVENT_TYPE.CDS_FINALISATION,
    eventTitle: 'CDS finalisation',
    source: EVENT_SOURCE.FINALISATION,
    status: getCustomsDeclarationStatus(resourceMessage.resource?.finalisation, resourceMessage.resource?.clearanceDecision),
    finalState: resourceMessage.resource?.finalisation?.finalState,
    version: resourceMessage.resource?.finalisation?.externalVersion,
    created: resourceMessage.resource?.finalisation?.messageSentAt ?? undefined
  }
}

const mapCdsErrorResourceEvent = (resourceMessage) => {
  const lastInboundError = resourceMessage.resource?.externalErrors?.at(-1)

  const errors = lastInboundError?.errors?.map(error => {
    return {
      errorCode: error.code,
      errorMessage: error.message,
      created: lastInboundError?.messageSentAt ?? undefined
    }
  })

  return {
    eventType: EVENT_TYPE.CDS_ERROR,
    eventTitle: 'CDS processing error',
    source: EVENT_SOURCE.CDS_ERROR,
    errors,
    created: lastInboundError?.messageSentAt ?? undefined
  }
}

const sortProcessingErrorCreatedDescending = (a, b) => {
  const aCreated = new Date(a?.created).getTime()
  const bCreated = new Date(b?.created).getTime()

  return bCreated - aCreated
}

const mapProcessingErrorResourceEvent = (mrn, resourceMessage) => {
  const latestProcessingError = resourceMessage.resource?.processingErrors?.sort((a, b) => sortProcessingErrorCreatedDescending(a, b))[0]

  let errors = []

  if (latestProcessingError) {
    errors = latestProcessingError.errors?.map(error => {
      let errorMessage = mrn ? error.message?.replace(mrn, `<strong class="btms-error-highlight">${mrn}</strong>`) : error.message
      errorMessage = errorMessage.replace(`EntryVersionNumber ${latestProcessingError.externalVersion}`, `<strong class="btms-error-highlight">EntryVersionNumber ${latestProcessingError.externalVersion}</strong>`)
      errorMessage = errorMessage.replace(`version number ${latestProcessingError.externalVersion}`, `<strong class="btms-error-highlight">version number ${latestProcessingError.externalVersion}</strong>`)

      return {
        errorCode: error.code,
        errorMessage,
        created: latestProcessingError.created ?? undefined
      }
    })
  }

  return {
    eventType: EVENT_TYPE.BTMS_ERROR,
    eventTitle: 'BTMS processing error',
    source: EVENT_SOURCE.PROCESSING_ERROR,
    errors,
    created: latestProcessingError?.created ?? undefined
  }
}

const mapImportPreNotificationResourceEvent = (resourceMessage) => {
  return {
    eventType: EVENT_TYPE.CHED,
    eventTitle: resourceMessage.resource?.importPreNotification?.referenceNumber,
    source: EVENT_SOURCE.IMPORT_PRE_NOTIFICATION,
    status: resourceMessage.resource?.importPreNotification?.status,
    decision: resourceMessage.resource?.importPreNotification?.decisionDate ? resourceMessage.resource?.importPreNotification?.partTwo?.decision?.decision : undefined,
    created: resourceMessage.resource?.importPreNotification?.updatedSource ?? undefined
  }
}

const mapTracesChedResourceEvent = (resourceMessage) => {
  const ched = resourceMessage.resource?.ched
  const documentStatusCode = ched?.exchangedDocument?.documentStatusCode

  return {
    eventType: EVENT_TYPE.CHED,
    eventTitle: ched?.exchangedDocument?.identifier,
    source: EVENT_SOURCE.TRACES_CHED,
    status: getTracesChedStatus(documentStatusCode),
    created: ched?.lastUpdated
  }
}

const mapChedReservation = (resourceMessage) => {
  if (resourceMessage.operation === 'Deleted') {
    return {
      eventType: EVENT_TYPE.QUANTITY_MANAGEMENT,
      eventTitle: 'Quantity Management',
      source: EVENT_SOURCE.TRACES_QUANTITY_MANAGEMENT,
      status: quantityStatusDescriptions['Deleted'],
      unsuccessfulReason: null,
      chedReference: resourceMessage?.resourceId?.split("_")?.at(0),
      created: resourceMessage?.timestamp,
      commodities: []
    }
  }

  const resource = resourceMessage?.resource
  const unsuccessfulReason = QUANTITY_RESERVATION_UNSUCCESSFUL_REASON_DECISION[resource?.reservation?.unsuccessfulReason]

  const commodities = resource?.reservation?.commodities?.map(reservationCommodity => {
    return {
      itemNo: reservationCommodity?.goodsItemNumber,
      commodityCode: reservationCommodity?.commodityCode,
      quantity: reservationCommodity?.quantity,
      unitOfMeasure: reservationCommodity?.unitOfMeasure
    }
  })

  return {
    eventType: EVENT_TYPE.QUANTITY_MANAGEMENT,
    eventTitle: 'Quantity Management',
    source: EVENT_SOURCE.TRACES_QUANTITY_MANAGEMENT,
    status: quantityStatusDescriptions[resource?.reservation?.status],
    unsuccessfulReason,
    chedReference: resource?.reservation?.chedId,
    created: resource?.reservation?.timestamp,
    commodities
  }
}

const mapIuuNotificationResourceEvent = (resourceMessage) => {
  const iuuNotification = resourceMessage?.resource?.iuuNotification
  const status = fisNotificationStatus(iuuNotification?.iuuOption)

  return {
    eventType: EVENT_TYPE.FIS_NOTIFICATION,
    eventTitle: iuuNotification?.reference,
    source: EVENT_SOURCE.IUU_NOTIFICATION,
    status: status.label,
    statusClass: status.className,
    created: iuuNotification?.lastUpdated
  }
}

const mapGmrResourceEvent = (resourceMessage) => {
  const gmr = resourceMessage?.resource

  return {
    eventType: EVENT_TYPE.GMR,
    eventTitle: gmr?.id,
    source: EVENT_SOURCE.GMR,
    state: gmr?.state,
    plannedDeparture: gmr?.plannedCrossing?.departsAt,
    checkedInArrival: gmr?.checkedInCrossing?.arrivesAt,
    timeOfArrival: gmr?.actualCrossing?.arrivesAt,
    created: gmr?.updatedSource
  }
}

const mapCustomsDeclarationSubResource = (subResourceType, resourceMessage) => {
  switch (subResourceType) {
    case (SUB_RESOURCE_TYPE.CLEARANCE_REQUEST):
      return mapClearanceRequestResourceEvent(resourceMessage)
    case (SUB_RESOURCE_TYPE.CLEARANCE_DECISION):
      return mapDecisionNotificationResourceEvent(resourceMessage)
    case (SUB_RESOURCE_TYPE.FINALISATION):
      return mapFinalisationResourceEvent(resourceMessage)
    case (SUB_RESOURCE_TYPE.EXTERNAL_ERROR):
      return mapCdsErrorResourceEvent(resourceMessage)
    default:
    // Do nothing
  }

  return null
}

export const mapResourceEvents = (mrn, chedRef, resourceEvents) => {
  const mappedResourceEvents = []

  resourceEvents.forEach((resourceEvent) => {
    try {
      const resourceMessage = JSON.parse(resourceEvent.message)

      if (resourceEvent.resourceType === RESOURCE_TYPE.CUSTOMS_DECLARATION) {
        const subResourceEvent = mapCustomsDeclarationSubResource(resourceEvent.subResourceType, resourceMessage)

        if (subResourceEvent) { mappedResourceEvents.push(subResourceEvent) }
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.PROCESSING_ERROR) {
        mappedResourceEvents.push(mapProcessingErrorResourceEvent(mrn, resourceMessage))
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.IMPORT_PRE_NOTIFICATION) {
        mappedResourceEvents.push(mapImportPreNotificationResourceEvent(resourceMessage))
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.TRACES_CHED) {
        mappedResourceEvents.push(mapTracesChedResourceEvent(resourceMessage))
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.CHED_RESERVATION) {
        mappedResourceEvents.push(mapChedReservation(resourceMessage))
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.IUU_NOTIFICATION) {
        mappedResourceEvents.push(mapIuuNotificationResourceEvent(resourceMessage))
      }

      if (resourceEvent.resourceType === RESOURCE_TYPE.GMR) {
        mappedResourceEvents.push(mapGmrResourceEvent(resourceMessage))
      }
    } catch (error) {
      logger.warn(`Unable to parse and map timeline resource event for resource Id ${mrn || chedRef}. ERROR: ${error.message}`)
    }
  })

  return mappedResourceEvents
}
