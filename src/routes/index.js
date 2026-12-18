import { accessibility } from './accessibility.js'
import { adminMessages } from './admin-messages.js'
import { adminDlq } from './admin-dlq.js'
import { adminDlqActionGet, adminDlqActionPost } from './admin-dlq-action.js'
import { adminDlqActionComplete } from './admin-dlq-action-complete.js'
import { adminEnvironmentConfig } from './admin-environment-config.js'
import { health } from './health.js'
import { staticAssetRoutes } from './static-assets.js'
import { home } from './home.js'
import { latestActivity } from './latest-activity.js'
import {
  reporting,
  reportingCharts,
  reportingDataExport,
  reportingLevelMatching
} from './reporting.js'
import { reportingCsv, restrictedReportingCsv } from './reporting.csv.js'
import { signinOidc } from './signin-oidc.js'
import { signIn } from './sign-in.js'
import { signInChoose } from './sign-in-choose.js'
import { signinOidcEntra } from './signin-oidc-entra.js'
import { signInEntra } from './sign-in-entra.js'
import { signOut } from './sign-out.js'
import { signedOut } from './signed-out.js'
import { search } from './search.js'
import { searchResult } from './search-result.js'
import { gmrSearchResult } from './gmr-search-result.js'
import { chromeDevtools } from './chrome-devtools.js'
import { cookiesGet, cookiesPost } from './cookies.js'
import { vrnTrnSearchResult } from './vrn-trn-search-result.js'

export default [
  accessibility,
  adminMessages,
  adminDlq,
  adminDlqActionGet,
  adminDlqActionPost,
  adminDlqActionComplete,
  adminEnvironmentConfig,
  cookiesGet,
  cookiesPost,
  chromeDevtools,
  gmrSearchResult,
  health,
  home,
  latestActivity,
  reporting,
  reportingCharts,
  reportingLevelMatching,
  reportingDataExport,
  reportingCsv,
  restrictedReportingCsv,
  signIn,
  ...signInChoose,
  signInEntra,
  signinOidc,
  signinOidcEntra,
  signedOut,
  signOut,
  search,
  searchResult,
  vrnTrnSearchResult,
  ...staticAssetRoutes
]
