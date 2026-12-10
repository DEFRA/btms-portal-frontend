import { config } from '../config/config.js'

const enableIuuSearch = config.get('isIuuSearchEnabled')

const iuuReferencePattern = /^GBN-FIS-[0-9]{2}-[0-9A-HJKMNP-TV-Z]{6}$/

export const searchKeys = {
  MRN: 'mrn',
  CHED_ID: 'chedId',
  CDS_CHED_ID: 'chedId',
  PARTIAL_CHED: 'chedId',
  CHED_LAST_SEVEN_OR_EIGHT_DIGITS: 'chedId',
  TRACES_CHED_ID: 'tracesChedId',
  DUCR: 'ducr',
  GMR_ID: 'gmrId',
  VRN_TRN: 'vrnOrTrn',
  IUU_REFERENCE: 'iuu'
}

// The admin messages search always supports FIS Notifications, whereas searchPatterns
// only includes IUU references when isIuuSearchEnabled is on
export const fisNotificationSearchPattern = {
  key: searchKeys.IUU_REFERENCE,
  pattern: iuuReferencePattern,
  description: 'FIS'
}

export const searchPatterns = [
  {
    key: searchKeys.MRN,
    pattern: /^\d{2}[A-Za-z]{2}[A-Za-z0-9]{14}$/,
    description: 'MRN'
  },
  {
    key: searchKeys.CHED_ID,
    pattern: /^CHED([ADP]|P{2})\.[A-Z]{2}\.2\d{3}\.\d{7,8}[VR]?$/,
    description: 'CHED'
  },
  {
    key: searchKeys.CDS_CHED_ID,
    pattern: /^GBCHD2\d{3}\.\d{7,8}[VR]?$/,
    description: 'CDS CHED'
  },
  {
    key: searchKeys.PARTIAL_CHED,
    pattern: /^2\d{3}\.\d{7,8}[VR]?$/,
    description: 'Partial CHED'
  },
  {
    key: searchKeys.CHED_LAST_SEVEN_OR_EIGHT_DIGITS,
    pattern: /^\d{7,8}[VR]?$/,
    description: 'last 7 or 8 digits of a CHED'
  },
  {
    key: searchKeys.DUCR,
    pattern: /^\dGB\d{12}-(?:[0-9A-Z()-]{1,19})$/,
    description: 'DUCR'
  },
  {
    key: searchKeys.GMR_ID,
    pattern: /^GMR[A-Z][0-9A-Z]{8}$/,
    description: 'GMR ID'
  },
  ...enableIuuSearch ? [{
    key: searchKeys.IUU_REFERENCE,
    pattern: iuuReferencePattern,
    description: 'IUU Reference'
  }] : []
]
