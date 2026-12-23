const paths = {
  ACCESSIBILITY: '/accessibility-statement',
  ADMIN_MESSAGES: '/admin/messages',
  ADMIN_DLQ: '/admin/dlq',
  ADMIN_DLQ_ACTION: '/admin/dlq/action',
  ADMIN_DLQ_ACTION_COMPLETE: '/admin/dlq/action-complete',
  ADMIN_ENVIRONMENT_CONFIG: '/admin/environment-config',
  CHROME_DEVTOOLS: '/.well-known/appspecific/com.chrome.devtools.json',
  COOKIES: '/cookies',
  GMR_SEARCH_RESULT: '/gmr-search-result',
  HEALTH: '/health',
  LANDING: '/',
  LATEST_ACTIVITY: '/latest-activity',
  REPORTING: '/reporting',
  REPORTING_CHARTS: '/reporting/charts',
  REPORTING_LEVEL_MATCHING: '/reporting/level-matching',
  REPORTING_DATA_EXPORT: '/reporting/data-export',
  REPORTING_CSV: '/reporting/{name}',
  RESTRICTED_REPORTING_CSV: '/restricted-reporting/{name}',
  SEARCH: '/search',
  SEARCH_RESULT: '/search-result',
  SIGN_IN: '/sign-in',
  SIGN_IN_CHOOSE: '/sign-in-choose',
  SIGN_IN_ENTRA: '/sign-in-entra',
  SIGN_OUT: '/sign-out',
  SIGNED_OUT: '/signed-out',
  SIGNIN_DEFRA_ID_CALLBACK: '/signin-oidc',
  SIGNIN_ENTRA_ID_CALLBACK: '/signin-entra-id',
  VRN_TRN_SEARCH_RESULT: '/vrn-trn-search-result'
}

const queryStringParams = {
  RESOURCE_TYPE: 'resourceType',
  SEARCH_TERM: 'searchTerm',
  SEARCH_TYPE: 'searchType',
  SHOW_TRACES_CHED_INFO: 'showTracesChedInfo',
  QUEUE: 'queue',
  ACTION: 'action'
}

const CACHE_CONTROL_NO_STORE = {
  privacy: 'default',
  otherwise: 'no-store'
}

export const NO_MATCH_CSV = 'no-matches.csv'
export const MANUAL_RELEASE_CSV = 'manual-releases.csv'
export const LEVEL_MATCHING_CSV = 'level-matching.csv'
export const CUSTOMS_DECLARATIONS_CSV = 'customs-declarations.csv'
export const IPAFFS_CHEDS_CSV = 'ipaffs-cheds.csv'
export const TRACES_CHEDS_CSV = 'traces-cheds.csv'

export { paths, queryStringParams, CACHE_CONTROL_NO_STORE }
