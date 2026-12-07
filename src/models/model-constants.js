import { constants } from 'http2'

export const DATE_FORMAT = 'd MMMM yyyy, HH:mm'

export const ANIMAL_PLANT_HEALTH_AGENCY = 'APHA'
export const HORTICULTURAL_MARKETING_INSPECTORATE = 'HMI'
export const HORTICULTURAL_MARKETING_INSPECTORATE_SMS = 'HMI - SMS'
export const HORTICULTURAL_MARKETING_INSPECTORATE_GMS = 'HMI - GMS'
export const FOODS_NOT_ANIMAL_ORIGIN = 'FNAO'
export const ILLEGAL_UNREPORTED_UNREGULATED = 'IUU'
export const PRODUCTS_OF_ANIMAL_ORIGIN = 'POAO'
export const PLANT_HEALTH_SEEDS_INSPECTORATE = 'PHSI'
export const DECISION_NOT_GIVEN = 'Decision not given'
export const NO_MATCH_DECISION_CODE = 'X00'

const NOT_ACCEPTABLE_DECISION = 'Not acceptable'
const IN_PROGRESS_STATUS = 'In progress'

export const chedTypes = {
  CHEDA: 'CVEDA',
  CHEDD: 'CED',
  CHEDP: 'CVEDP',
  CHEDPP: 'CHEDPP'
}

export const checkStatusToOutcome = {
  Hold: 'Hold',
  'To do': 'Hold',
  'To be inspected': 'Hold',
  Compliant: 'Compliant',
  'Auto cleared': 'Compliant',
  'Not inspected': 'Compliant',
  'Non compliant': 'Non compliant'
}

export const decisionCodeDescriptions = {
  C01: 'Customs Freight Simplified Procedures (CFSP)',
  C02: 'No inspection required',
  C03: 'Inspection complete',
  C05: 'Inspection complete temporary admission',
  C06: 'Inspection complete T5 procedure',
  C07: 'IUU inspection complete',
  C08: 'IUU inspection not applicable',
  E01: 'Data error SFD vs Non CFSP loc',
  E02: 'Data error full dec vs CFSP loc',
  E03: 'Unexpected data - transit, transhipment or specific warehouse',
  H01: 'Awaiting decision',
  H02: 'To be inspected',
  N01: NOT_ACCEPTABLE_DECISION,
  N02: 'Destroy',
  N03: 'Transform',
  N04: 'Re-export or re-dispatch',
  N05: 'Use for other purposes',
  N06: 'Refused',
  N07: NOT_ACCEPTABLE_DECISION,
  X00: 'No match'
}

export const checkCodeToAuthorityMapping = {
  H218: HORTICULTURAL_MARKETING_INSPECTORATE,
  H219: PLANT_HEALTH_SEEDS_INSPECTORATE,
  H220: HORTICULTURAL_MARKETING_INSPECTORATE,
  H221: ANIMAL_PLANT_HEALTH_AGENCY,
  H222: PRODUCTS_OF_ANIMAL_ORIGIN,
  H223: FOODS_NOT_ANIMAL_ORIGIN,
  H224: ILLEGAL_UNREPORTED_UNREGULATED
}

export const checkCodeToAuthorityNameMapping = {
  H218: HORTICULTURAL_MARKETING_INSPECTORATE_SMS,
  H220: HORTICULTURAL_MARKETING_INSPECTORATE_GMS
}

export const checkCodeToDocumentCodeMapping = {
  H218: ['N002', 'C085'],
  H219: ['N851', '9115', 'C085'],
  H220: ['N002', 'C085'],
  H221: ['C640'],
  H222: ['N853'],
  H223: ['C678'],
  H224: ['C673', 'C641']
}

export const IUUDocumentCodes = ['C641', 'C673']

export const chedStatusDescriptions = {
  AMEND: 'Amend',
  CANCELLED: 'Cancelled',
  DELETED: 'Deleted',
  IN_PROGRESS: IN_PROGRESS_STATUS,
  MODIFY: 'Modify',
  PARTIALLY_REJECTED: 'Partially rejected',
  REJECTED: 'Rejected',
  REPLACED: 'Replaced',
  SPLIT_CONSIGNMENT: 'Split consignment',
  SUBMITTED: 'New',
  VALIDATED: 'Valid'
}

export const TRACES_CHED_STATUS = {
  NEW: '1',
  AUTHORISED_FOR_ONWARD_TRAVEL: '35',
  REJECTED: '41',
  IN_PROGRESS: '42',
  REPLACED: '44',
  DRAFT: '47',
  DELETED: '55',
  CANCELLED: '64',
  SPLIT: '68',
  VALIDATED: '70',
  AUTHORISED_FOR_ONWARD_TRANSPORTATION: '97',
  AUTHORISED_FOR_TRANSIT: '99',
  PARTIALLY_REJECTED: '122',
  AUTHORISED_FOR_TRANSFER_TO: '124',
  AUTHORISED_FOR_TRANSHIPMENT: '146'
}

export const tracesDecisionConclusionDescriptions = {
  ACCEPTABLE_FOR_INTERNAL_MARKET: 'Acceptable for internal market',
  ACCEPTABLE_FOR_FREE_CIRCULATION: 'Acceptable for free circulation',
  ACCEPTABLE_FOR_DIRECT_TRANSIT: 'Acceptable for direct transit',
  ACCEPTABLE_FOR_INDIRECT_TRANSIT: 'Acceptable for indirect transit',
  ACCEPTABLE_FOR_MONITORING: 'Acceptable for monitoring',
  ACCEPTABLE_FOR_ONWARD_TRANSPORTATION: 'Acceptable for onward transportation',
  ACCEPTABLE_FOR_ONWARD_TRAVEL: 'Acceptable for onward travel',
  ACCEPTABLE_FOR_PRIVATE_IMPORT: 'Acceptable for private import',
  ACCEPTABLE_FOR_TEMPORARY_ADMISSION: 'Acceptable for temporary admission',
  ACCEPTABLE_FOR_TRANSFER: 'Acceptable for transfer',
  ACCEPTABLE_FOR_TRANSHIPMENT: 'Acceptable for transhipment',
  ACCEPTABLE_FOR_TRANSIT_TO_US_OR_NATO_BASE: 'Acceptable for transit to US or NATO base',
  NOT_ACCEPTABLE: NOT_ACCEPTABLE_DECISION
}

export const closedChedStatuses = ['CANCELLED', 'REPLACED']

export const CDS_STATUSES = {
  IN_PROGRESS_AWAITING_TRADER: 'In progress - Awaiting trader',
  IN_PROGRESS_AWAITING_IPAFFS: 'In progress - Awaiting IPAFFS',
  IN_PROGRESS_AWAITING_CDS: 'In progress - Awaiting CDS',
  IN_PROGRESS: IN_PROGRESS_STATUS,
  FINALISED_MANUALLY_RELEASED: 'Finalised - Manually released',
  FINALISED_RELEASED: 'Finalised - Released',
  FINALISED_CANCELLED_AFTER_ARRIVAL: 'Finalised - Cancelled after arrival',
  FINALISED_CANCELLED_WHILE_PRE_LODGED: 'Finalised - Cancelled while pre-lodged',
  FINALISED_DESTROYED: 'Finalised - Destroyed',
  FINALISED_SEIZED: 'Finalised - Seized',
  FINALISED_RELEASED_TO_KINGS_WAREHOUSE: 'Finalised - Released to King’s warehouse',
  FINALISED_TRANSFERRED_TO_MSS: 'Finalised - Transferred to MSS',
  UNKNOWN: 'Unknown'
}

export const QUANTITY_STATUSES = {
  UNRESERVED: 'Unreserved',
  RESERVED: 'Reserved',
  CONSUMED: 'Consumed',
  UNSUCCESSFUL: 'Unsuccessful',
  DELETED: 'Deleted'
}

export const quantityStatusDescriptions = {
  Reserved: QUANTITY_STATUSES.RESERVED,
  Consumed: QUANTITY_STATUSES.CONSUMED,
  Unsuccessful: QUANTITY_STATUSES.UNSUCCESSFUL,
  Deleted: QUANTITY_STATUSES.DELETED
}

export const finalStateMappings = {
  0: CDS_STATUSES.FINALISED_RELEASED,
  1: CDS_STATUSES.FINALISED_CANCELLED_AFTER_ARRIVAL,
  2: CDS_STATUSES.FINALISED_CANCELLED_WHILE_PRE_LODGED,
  3: CDS_STATUSES.FINALISED_DESTROYED,
  4: CDS_STATUSES.FINALISED_SEIZED,
  5: CDS_STATUSES.FINALISED_RELEASED_TO_KINGS_WAREHOUSE,
  6: CDS_STATUSES.FINALISED_TRANSFERRED_TO_MSS
}

export const iuuDecisionDisplay = {
  IUUOK: 'IUU inspection complete',
  IUUNotCompliant: 'IUU not compliant',
  IUUNA: 'IUU inspection not applicable'
}

export const hmiGmsInternalDecisionCodes = new Set(['E87', 'E82'])
export const noMatchInternalDecisionCodes = new Set([
  'E20',
  'E30',
  'E31',
  'E40',
  'E41',
  'E42',
  'E43',
  'E44',
  'E45',
  'E46',
  'E47',
  'E70',
  'E71',
  'E72',
  'E73',
  'E75',
  'E76',
  'E82',
  'E83',
  'E84',
  'E87',
  'E99'
])
export const internalDecisionCodeDescriptions = {
  E20: 'No match - Incorrect commodity code',
  E30: 'No match - Incorrect net weight',
  E31: 'No match - Incorrect quantity',
  E40: 'No match - Unknown reservation error',
  E41: 'No match - reservation commodity code mismatch',
  E42: 'No match - CHED status prevents reservation',
  E43: 'No match - Insufficient quantity',
  E44: 'No match - quantity already consumed',
  E45: 'No match - reservation line number mismatch',
  E46: 'No match - unit of measure mismatch',
  E47: 'No match - quantity management unavailable',
  E70: 'No match - CHED cannot be found',
  E71: 'No match - CHED cancelled',
  E72: 'No match - CHED replaced',
  E73: 'No match - CHED deleted',
  E74: 'Hold - Partially rejected',
  E75: 'No match - Split consignment',
  E76: 'No match - No matching IUU notification',
  E82: 'No match - Selected for HMI GMS inspection',
  E83: 'No match',
  E84: 'No match - Incorrect CHED type',
  E85: 'Hold - PHSI decision not provided',
  E86: 'Hold - HMI decision not provided',
  E87: 'No match - Selected for HMI GMS inspection',
  E88: 'Hold - Awaiting IPAFFS update',
  E99: 'No match - Unknown error'
}

// Order of these checks matter. It returns the 'worst' case of all the item decisions first.
export const ORDERED_CLEARANCE_DECISIONS = [
  { type: 'item', code: 'E03', description: `Data Error - ${decisionCodeDescriptions.E03}` },
  { type: 'item', code: 'N01', description: `Refuse - ${decisionCodeDescriptions.N01}` },
  { type: 'item', code: 'N02', description: `Refuse - ${decisionCodeDescriptions.N02}` },
  { type: 'item', code: 'N03', description: `Refuse - ${decisionCodeDescriptions.N03}` },
  { type: 'item', code: 'N04', description: `Refuse - ${decisionCodeDescriptions.N04}` },
  { type: 'item', code: 'N05', description: `Refuse - ${decisionCodeDescriptions.N05}` },
  { type: 'item', code: 'N06', description: `Refuse - ${decisionCodeDescriptions.N06}` },
  { type: 'item', code: 'N07', description: `Refuse - ${decisionCodeDescriptions.N07}` },
  { type: 'item', code: 'X00', checkCode: 'H224', description: `Refuse - ${iuuDecisionDisplay.IUUNotCompliant}` },
  { type: 'result', code: 'E70', description: internalDecisionCodeDescriptions.E70 },
  { type: 'result', code: 'E71', description: internalDecisionCodeDescriptions.E71 },
  { type: 'result', code: 'E72', description: internalDecisionCodeDescriptions.E72 },
  { type: 'result', code: 'E73', description: internalDecisionCodeDescriptions.E73 },
  { type: 'result', code: 'E75', description: internalDecisionCodeDescriptions.E75 },
  { type: 'result', code: 'E87', description: internalDecisionCodeDescriptions.E87 },
  { type: 'result', code: 'E84', description: internalDecisionCodeDescriptions.E84 },
  { type: 'result', code: 'E99', description: internalDecisionCodeDescriptions.E99 },
  { type: 'item', code: 'H01', description: `Hold - ${DECISION_NOT_GIVEN}` },
  { type: 'item', code: 'H02', description: `Hold - ${decisionCodeDescriptions.H02}` },
  { type: 'result', code: 'E88', description: internalDecisionCodeDescriptions.E88 },
  { type: 'result', code: 'E74', description: internalDecisionCodeDescriptions.E74 },
  { type: 'result', code: 'E85', description: internalDecisionCodeDescriptions.E85 },
  { type: 'result', code: 'E86', description: internalDecisionCodeDescriptions.E86 },
  { type: 'item', code: 'C02', description: `Release - ${decisionCodeDescriptions.C02}` },
  { type: 'item', code: 'C03', description: `Release - ${decisionCodeDescriptions.C03}` },
  { type: 'item', code: 'C05', description: `Release - ${decisionCodeDescriptions.C05}` },
  { type: 'item', code: 'C06', description: `Release - ${decisionCodeDescriptions.C06}` },
  { type: 'item', code: 'C07', description: `Release - ${decisionCodeDescriptions.C07}` },
  { type: 'item', code: 'C08', description: `Release - ${decisionCodeDescriptions.C08}` }
]

export const ORDERED_CDS_STATUSES = [
  CDS_STATUSES.IN_PROGRESS_AWAITING_TRADER,
  CDS_STATUSES.IN_PROGRESS_AWAITING_IPAFFS,
  CDS_STATUSES.IN_PROGRESS_AWAITING_CDS,
  CDS_STATUSES.IN_PROGRESS,
  CDS_STATUSES.FINALISED_MANUALLY_RELEASED,
  CDS_STATUSES.FINALISED_RELEASED,
  CDS_STATUSES.FINALISED_CANCELLED_AFTER_ARRIVAL,
  CDS_STATUSES.FINALISED_CANCELLED_WHILE_PRE_LODGED,
  CDS_STATUSES.FINALISED_DESTROYED,
  CDS_STATUSES.FINALISED_SEIZED,
  CDS_STATUSES.FINALISED_RELEASED_TO_KINGS_WAREHOUSE,
  CDS_STATUSES.FINALISED_TRANSFERRED_TO_MSS,
  CDS_STATUSES.UNKNOWN
]

export const DECISION_MODE = {
  ACTIVE: 'Active', // Decision that is sent downstream
  PASSIVE: 'Passive' // Decision is not sent downstream
}

export const HIGHER_LEVEL_DECISION_CODE = {
  COMMODITY_CODE_CHECK: 'E20', // Level 2
  WEIGHT_CHECK: 'E30', // Level 3
  QUANTITY_CHECK: 'E31' // Level 3
}

export const EU_COUNTRY_CODES = new Set ([
  'AT', // Austria
  'BE', // Belgium
  'BG', // Bulgaria
  'HR', // Croatia
  'CY', // Cyprus
  'CZ', // Czech Republic
  'DK', // Denmark
  'EE', // Estonia
  'FI', // Finland
  'FR', // France
  'DE', // Germany
  'GR', // Greece
  'HU', // Hungary
  'IS', // Iceland
  'IE', // Ireland
  'IT', // Italy
  'LV', // Latvia
  'LI', // Liechtenstein
  'LT', // Lithuania
  'LU', // Luxembourg
  'MT', // Malta
  'NL', // Netherlands
  'NO', // Norway
  'PL', // Poland
  'PT', // Portugal
  'RO', // Romania
  'SK', // Slovakia
  'SI', // Slovenia
  'ES', // Spain
  'SE', // Sweden
  'CH', // Switzerland
])

export const DLQ_ACTION = {
  REDRIVE: 'Redrive',
  DRAIN: 'Drain'
}

export const DLQ_GROUP = {
  BTMS_GATEWAY: 'BTMS Gateway',
  PROCESSOR: 'Processor',
  REPORTING: 'Reporting',
  DECISION_DERIVER: 'Decision Deriver'
}

export const DLQ_ACTION_SUCCESSFUL_RESPONSE_STATUSES = new Set([
  constants.HTTP_STATUS_OK,
  constants.HTTP_STATUS_ACCEPTED
])

export const UNSUCCESSFUL_QUANTITY_RESERVATION_REASONS = {
  E40: 'An unknown reservation error has occurred.',
  E41: 'The commodity code on the customs declaration does not match the commodity code on the CHED. Update the customs declaration or CHED so the commodity codes match.',
  E42: 'The CHED status does not allow its quantity to be reserved. Check the CHED in TRACES and update it as required.',
  E43: 'The customs declaration is attempting to reserve more than the quantity available on the CHED. Amend the quantity on the customs declaration.',
  E44: 'The quantity has already been consumed for this customs declaration and CHED. Update the customs declaration with a new CHED reference.',
  E45: 'A CHED line number included in the reservation request does not correspond to a line that exists on the CHED. Contact the National Clearance Hub.',
  E46: 'The unit of measure on the customs declaration and CHED do not match. Update a document so the units of measure align.',
  E47: 'Due to a technical issue TRACES cannot run its automated calculation checks. Contact the National Clearance Hub.'
}

export const QUANTITY_RESERVATION_UNSUCCESSFUL_REASON_DECISION = {
  Unrecognised: internalDecisionCodeDescriptions['E40'],
  BaseForExtract: internalDecisionCodeDescriptions['E40'],
  PcaDocumentUsed: internalDecisionCodeDescriptions['E40'],
  CountryOfDestinationMismatch: internalDecisionCodeDescriptions['E40'],
  LicenceHolderMismatch: internalDecisionCodeDescriptions['E40'],
  CnCodesMismatch: internalDecisionCodeDescriptions['E41'],
  InappropriateStatus: internalDecisionCodeDescriptions['E42'],
  QuantitiesInsufficient: internalDecisionCodeDescriptions['E43'],
  WriteOffExists: internalDecisionCodeDescriptions['E44'],
  LineNumbersMismatch: internalDecisionCodeDescriptions['E45'],
  MeasurementUnitMismatch: internalDecisionCodeDescriptions['E46'],
  QuantitiesCannotBeValidated: internalDecisionCodeDescriptions['E47']
}

export const SHOW_LEVEL_ONE_NO_MATCH_DETAILS_LIST = new Set([
  'E70'
])

export const SHOW_LEVEL_TWO_NO_MATCH_DETAILS_LIST = new Set([
  'E20'
])

export const SHOW_LEVEL_THREE_NO_MATCH_DETAILS_LIST = new Set([
  'E30',
  'E31'
])

export const NO_MATCH_DETAIL = {
  E70: { title: 'Document not found', descriptionTemplateHandler: (documentReference) => documentReference
      ? `Document reference <strong>${documentReference}</strong> cannot be found. Check the reference is correct.`
      : 'Document reference cannot be found. Check the reference is correct.' },
  E20: { title: 'Incorrect commodity code', descriptionTemplateHandler: (commodityCode, documentReferences) => commodityCode
      ? `Commodity code <strong>${commodityCode}</strong> cannot be found on ${documentReferences}. Check that the commodity code is correct.`
      : `Commodity code cannot be found on ${documentReferences}. Check that the commodity code is correct.` },
  E30: { title: 'Incorrect quantity or weight', descriptionTemplateHandler: (weightOrQuantity, documentReferences) => weightOrQuantity
      ? `The declared quantity/weight (<strong>${weightOrQuantity}</strong>) does not match document ${documentReferences}.`
      : `The declared quantity/weight does not match document ${documentReferences}.` },
  E31: { title: 'Incorrect quantity or weight', descriptionTemplateHandler: (weightOrQuantity, documentReferences) => weightOrQuantity
      ? `The declared quantity/weight (<strong>${weightOrQuantity}</strong>) does not match document ${documentReferences}.`
      : `The declared quantity/weight does not match document ${documentReferences}.` }
}
