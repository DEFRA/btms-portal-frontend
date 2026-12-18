import { config } from '../config/config.js'
import { dateRange } from './schemas/date-range.js'
import { paths, CACHE_CONTROL_NO_STORE } from './route-constants.js'
import { getMatchingReports, getReports, getSummary } from '../services/reporting.js'
import { mapMatchingReports, mapReports, mapSummary } from '../models/reports.js'
import { format } from 'date-fns'
import {
  getFromAndTo,
  getIntervals,
  formatDayInPast,
  formatToday,
  formatYesterday,
  formatReportingDate
} from '../utils/dates.js'
import { isInFeatureGroup } from '../auth/check-groups.js'
import { APP_SCOPES, AUTH_FEATURES } from '../auth/auth-constants.js'

const getQueryString = (startDate, endDate) =>
  new URLSearchParams({
    startDate,
    endDate
  })

const dateFormat = 'd/M/yyyy'
const dataExportAvailableFrom = '6th November 2026'
const levelMatchingScopes = config.get(
  `auth.feature.${AUTH_FEATURES.LEVEL_MATCHING_REPORTS}.allowedScopes`
)

const pages = {
  summary: {
    key: 'summary',
    path: paths.REPORTING,
    title: 'BTMS reporting data',
    view: './includes/reporting-reports.njk'
  },
  charts: {
    key: 'charts',
    path: paths.REPORTING_CHARTS,
    title: 'Chart view - BTMS reporting data',
    view: './includes/reporting-charts.njk'
  },
  levelMatching: {
    key: 'level-matching',
    path: paths.REPORTING_LEVEL_MATCHING,
    title: 'L1, L2 & L3 matching - BTMS reporting data',
    view: './includes/reporting-level-matching.njk'
  },
  dataExport: {
    key: 'data-export',
    path: paths.REPORTING_DATA_EXPORT,
    title: 'Data export - BTMS reporting data',
    view: './includes/reporting-data-export.njk'
  }
}

const canViewDataExport = (request) =>
  Boolean(request.auth.credentials.scope?.includes(APP_SCOPES.ADMIN))

const canViewLevelMatching = (request) =>
  isInFeatureGroup(
    AUTH_FEATURES.LEVEL_MATCHING_REPORTS,
    request.auth.credentials.scope
  )

const getDateProps = () => {
  const daysToLastWeek = 6
  const daysToLastMonth = 29
  const maxReportingDays = 122

  const todaysDate = formatToday()
  const today = getQueryString(todaysDate, todaysDate)
  const yesterdaysDate = formatYesterday()
  const yesterday = getQueryString(yesterdaysDate, yesterdaysDate)
  const lastWeekDate = formatDayInPast(daysToLastWeek)
  const lastWeek = getQueryString(lastWeekDate, todaysDate)
  const lastMonthDate = formatDayInPast(daysToLastMonth)
  const lastMonth = getQueryString(lastMonthDate, todaysDate)
  const earliestReportingDate = formatDayInPast(maxReportingDays)

  return {
    todaysDate,
    today,
    yesterday,
    lastWeek,
    lastMonth,
    earliestReportingDate
  }
}

const getPageViewModel = (request, page) => {
  const { startDate, endDate } = request.query
  const csvQuery = getQueryString(
    format(startDate, dateFormat),
    format(endDate, dateFormat)
  )
  const timePeriod = `${formatReportingDate(startDate)} to ${formatReportingDate(endDate)}`

  return {
    ...getDateProps(),
    csvQuery,
    timePeriod,
    startDate: format(startDate, dateFormat),
    endDate: format(endDate, dateFormat),
    pagePath: page.path,
    activePage: page.key,
    pageTitle: page.title,
    reportingView: page.view,
    showLevelMatchingReports: canViewLevelMatching(request),
    showDataExport: canViewDataExport(request),
    dataExportAvailableFrom
  }
}

const createFailAction = (page) => async (request, h, error) => {
  request.logger.setBindings({ error })

  const { startDate, endDate } = request.query

  const requiredMessage = {
    startDate: 'Enter a start date',
    endDate: 'Enter an end date'
  }

  const filteredErrors = error.details.filter(
    ({ type }) => type !== 'any.ref'
  )

  const errors = filteredErrors.reduce((errs, detail) => {
    if (detail.type === 'date.format' && detail.context.value === '') {
      errs[detail.context.key] = requiredMessage[detail.context.key]
      return errs
    }
    errs[detail.context.key] = detail.message
    return errs
  }, {})

  const errorList = filteredErrors.map((detail) => {
    const text =
      detail.type === 'date.format' && detail.context.value === ''
        ? requiredMessage[detail.context.key]
        : detail.message

    return {
      text,
      href: `#${detail.context.key}`
    }
  })

  return h
    .view('reporting', {
      ...getDateProps(),
      startDate,
      endDate,
      pagePath: page.path,
      activePage: page.key,
      pageTitle: page.title,
      reportingView: page.view,
      showLevelMatchingReports: canViewLevelMatching(request),
      showDataExport: canViewDataExport(request),
      dataExportAvailableFrom,
      errors,
      errorList
    })
    .takeover()
}

const pageRouteOptions = (page) => ({
  auth: 'session',
  cache: CACHE_CONTROL_NO_STORE,
  validate: {
    query: dateRange.unknown(),
    failAction: createFailAction(page)
  }
})

const getReportsPageData = async (request) => {
  const { startDate, endDate } = request.query
  const [from, to] = getFromAndTo(startDate, endDate)
  const intervals = getIntervals(startDate, endDate)
  const payload = await getReports(request, from, to, intervals)
  const labels = intervals.map((interval) => format(interval, 'dd MMM HH:mm'))

  return {
    reports: mapReports(payload, labels),
    labels
  }
}

const getSummaryPageData = async (request) => {
  const { startDate, endDate } = request.query
  const [from, to] = getFromAndTo(startDate, endDate)
  const payload = await getSummary(request, from, to)

  return {
    reports: mapSummary(payload)
  }
}

export const reporting = {
  method: 'get',
  path: paths.REPORTING,
  options: pageRouteOptions(pages.summary),
  handler: async (request, h) => {
    const reportsPageData = await getSummaryPageData(request)

    return h.view('reporting', {
      ...getPageViewModel(request, pages.summary),
      ...reportsPageData
    })
  }
}

export const reportingCharts = {
  method: 'get',
  path: paths.REPORTING_CHARTS,
  options: pageRouteOptions(pages.charts),
  handler: async (request, h) => {
    const reportsPageData = await getReportsPageData(request)

    return h.view('reporting', {
      ...getPageViewModel(request, pages.charts),
      ...reportsPageData
    })
  }
}

export const reportingLevelMatching = {
  method: 'get',
  path: paths.REPORTING_LEVEL_MATCHING,
  options: {
    ...pageRouteOptions(pages.levelMatching),
    auth: {
      strategy: 'session',
      scope: levelMatchingScopes
    }
  },
  handler: async (request, h) => {
    const { startDate, endDate } = request.query
    const [from, to] = getFromAndTo(startDate, endDate)
    const payload = await getMatchingReports(request, from, to)

    return h.view('reporting', {
      ...getPageViewModel(request, pages.levelMatching),
      matchingReports: mapMatchingReports(payload)
    })
  }
}

export const reportingDataExport = {
  method: 'get',
  path: paths.REPORTING_DATA_EXPORT,
  options: {
    ...pageRouteOptions(pages.dataExport),
    auth: {
      strategy: 'session',
      scope: [APP_SCOPES.ADMIN]
    }
  },
  handler: async (request, h) =>
    h.view('reporting', getPageViewModel(request, pages.dataExport))
}
