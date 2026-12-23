import globalJsdom from 'global-jsdom'
import wreck from '@hapi/wreck'
import {
  getAllByRole,
  getAllByText,
  getByRole, getByText, queryAllByText,
  queryByRole,
  queryByText,
  within
} from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { paths, queryStringParams } from '../../src/routes/route-constants.js'
import { config } from '../../src/config/config.js'
import { HIGHER_LEVEL_DECISION_CODE } from '../../src/models/model-constants.js'
import { initialiseServer } from '../utils/initialise-server.js'
import { createAuthedUser, setupAuthedAdminUserSession, setupAuthedUserSession } from '../unit/utils/session-helper.js'
import { initFilters } from '../../src/client/javascripts/filters.js'

afterEach(() => {
  config.set('isTracesChedsEnabled', false)
  config.set('isQuantityStatusEnabled', false)
  config.set('isFisNotificationsEnabled', false)
})

const provider = {
  authorization_endpoint: 'https://auth.endpoint',
  token_endpoint: 'https://token.endpoint'
}

const createCustomsDeclaration = (mrn, ducr, updated) => {
  return {
    movementReferenceNumber: mrn,
    clearanceRequest: {
      declarationUcr: ducr,
      commodities: [
        {
          itemNumber: 1,
          taricCommodityCode: '0304719030',
          goodsDescription: 'FROZEN MSC A COD FILLETS',
          netMass: '17088.98',
          supplementaryUnits: 0,
          documents: [
            {
              documentReference: 'CHEDA.GB.2025.0000001',
              documentCode: 'N002'
            }
          ],
          checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
        },
        {
          itemNumber: 2,
          taricCommodityCode: '0304720000',
          goodsDescription: 'FROZEN MSC HADDOCK FILLETS',
          netMass: '4618.35',
          documents: [
            {
              documentReference: 'CHEDP.GB.2025.0000002',
              documentCode: 'N853'
            }
          ],
          checks: [
            {
              departmentCode: 'HMI',
              checkCode: 'H222'
            }
          ]
        },
        {
          itemNumber: 3,
          taricCommodityCode: '1602321990',
          goodsDescription: 'JBB VIENNESE ROAST 2 KG',
          netMass: '87.07',
          documents: [
            {
              documentReference: 'CHEDP.BB.2025.NOMATCH',
              documentCode: 'N002'
            }
          ],
          checks: [{ checkCode: 'H220', departmentCode: 'HMI' }]
        }
      ]
    },
    clearanceDecision: {
      results: [
        {
          itemNumber: 1,
          checkCode: 'H218',
          decisionCode: 'C03',
          documentReference: 'CHEDA.GB.2025.0000001'
        },
        {
          itemNumber: 2,
          checkCode: 'H222',
          decisionCode: 'H01',
          documentReference: 'CHEDP.GB.2025.0000002',
          mode: null
        },
        {
          itemNumber: 3,
          checkCode: 'H220',
          decisionCode: 'X00',
          documentReference: 'CHEDP.BB.2025.NOMATCH',
          decisionReason:
            'This CHED reference cannot be found on the customs declaration. Please check that the reference is correct.',
          internalDecisionCode: 'E70',
          mode: 'Active'
        }
      ]
    },
    finalisation: {
      finalState: '0',
      isManualRelease: false
    },
    updated
  }
}

const createImportPreNotification = (chedRef, chedType, status, updated, complementId, commodityId, complementName, data) => {
  return {
    importPreNotification: {
      referenceNumber: chedRef,
      importNotificationType: chedType,
      status,
      updatedSource: updated,
      partOne: {
        commodities: {
          commodityComplements: [
            {
              complementId,
              commodityId,
              complementName
            }
          ],
          complementParameterSets: [
            {
              uniqueComplementId: 'bbdb5c23-0f7c-4c8f-ac1d-8d81aacdc0d9',
              complementId,
              keyDataPair: [{ key: 'netweight', data }]
            }
          ]
        }
      }
    }
  }
}

const createGmr = (gmrId, linkedCustomsDeclaration) => {
  return {
    gmr: {
      id: gmrId,
      declarations: {
        customs: [
          { "id": linkedCustomsDeclaration }
        ],
        transits: []
      }
    }
  }
}

const customsDeclarations = [
  createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z')
]

const importPreNotifications = [
  createImportPreNotification('CHEDP.GB.2025.0000002', 'CVEDP', 'VALIDATED', '2025-04-22T16:55:17.330Z', '2', '0202', 'Dog Chew', '4618.35'),
  createImportPreNotification('CHEDA.GB.2025.0000001', 'CVEDA', 'CANCELLED', '2025-04-22T16:55:17.330Z', '1', '0101', 'Equus asinus', '2')
]

const relatedImportDeclarations = {
  customsDeclarations,
  importPreNotifications
}

const emptyResourceEvents = []


const createTracesChed = (identifier, updated, documentStatusCode = '1') => ({
  ched: {
    exchangedDocument: {
      identifier,
      documentStatusCode,
      secondSignatoryAuthentication: {
        typeCode: '1',
        includedClause: [
          { identifier: 'DECISION_CONCLUSION', content: 'ACCEPTABLE_FOR_FREE_CIRCULATION' }
        ]
      }
    },
    lastUpdated: updated,
    specifiedConsignment: {
      includedConsignmentItem: [
        {
          includedTradeLineItem: [
            {
              sequenceNumeric: 0,
              applicableClassification: null,
              scientificName: null,
              netWeight: { content: '3600', unitCode: 'KGM' },
              grossWeight: { content: '3700', unitCode: 'KGM' }
            },
            {
              sequenceNumeric: 1,
              applicableClassification: [
                { systemId: 'CN', classCode: { value: '03019985' } }
              ],
              scientificName: 'Salmo salar',
              netWeight: { content: '1000', unitCode: 'KGM' },
              grossWeight: null
            }
          ]
        }
      ]
    }
  },
  created: '2025-01-01T09:00:00.000Z',
  updated
})

const reservation = (status, { chedId = 'CHEDA.GB.2025.0000001', mrn = '24GB0Z8WEJ9ZBTL73B' } = {}) => ({
  reservation: {
    chedId,
    mrn,
    status,
    timestamp: '2025-06-01T09:30:00.000Z',
    commodities: []
  }
})

jest.mock('@hapi/wreck', () => ({
  get: jest.fn()
}))

const COOKIE_POLICY_HEADER = {
  cookie: 'cookiePolicy=' + Buffer.from('{"analytics": "no"}').toString('base64')
}

const searchResultUrl = (searchTerm) => `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=${searchTerm}`
const searchResultLevelsViewUrl = (searchTerm) => `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=${searchTerm}#levels-view`

const injectSearchResult = async (url) => {
  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  return server.inject({
    method: 'get',
    url,
    auth: { strategy: 'session', credentials }
  })
}

const injectSearchResultWithCookie = async (url) => {
  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  return server.inject({
    method: 'get',
    url,
    auth: { strategy: 'session', credentials },
    headers: COOKIE_POLICY_HEADER
  })
}

test('shows search results', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarations })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload, headers } = await injectSearchResultWithCookie(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  const declaration = getByRole(document.body, 'group', {
    name: '24GB0Z8WEJ9ZBTL73B'
  })
  expect(declaration).toHaveAttribute('open')

  expect(
    getByRole(declaration, 'row', {
      name: '3 1602321990 JBB VIENNESE ROAST 2 KG 87.07 CHEDP.BB.2025.NOMATCH Document not found Document reference CHEDP.BB.2025.NOMATCH cannot be found. Check the reference is correct. No HMI - GMS No match - CHED cannot be found'
    })
  ).toBeInTheDocument()

  expect(
    getByRole(declaration, 'row', {
      name: '2 0304720000 FROZEN MSC HADDOCK FILLE… FROZEN MSC HADDOCK FILLETS 4618.35 CHEDP.GB.2025.0000002 Yes POAO Hold - Awaiting decision'
    })
  ).toBeInTheDocument()

  expect(
    getByRole(declaration, 'row', {
      name: '1 0304719030 FROZEN MSC A COD FILLETS 17088.98 CHEDA.GB.2025.0000001 Yes HMI - SMS Release - CHED cancelled'
    })
  ).toBeInTheDocument()

  const notification1 = getByRole(document.body, 'group', {
    name: 'CHEDP.GB.2025.0000002'
  })
  expect(notification1.hasAttribute('open')).toBe(true)

  expect(
    getByRole(notification1, 'row', {
      name: '2 0202 Dog Chew 4618.35 POAO Decision not given'
    })
  ).toBeInTheDocument()

  const closedNotification = getByRole(document.body, 'group', {
    name: 'CHEDA.GB.2025.0000001'
  })
  expect(closedNotification.hasAttribute('open')).toBe(false)

  expect(
    getByRole(closedNotification, 'row', {
      name: '1 0101 Equus asinus 2 APHA Decision not given'
    })
  ).not.toBeVisible()

  expect(document.querySelectorAll('script[nonce]').length).toBe(2)
  expect(document.title).toBe(
    'Showing result for 24GB0Z8WEJ9ZBTL73B - Border Trade Matching Service'
  )
})

test('results can be filtered', async () => {
  const user = userEvent.setup()

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarations })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const query = {
    [queryStringParams.SEARCH_TERM]: '24GB0Z8WEJ9ZBTL73B',
    authority: 'APHA',
    chedAuthority: 'HMI'
  }
  const queryString = new URLSearchParams(query).toString()

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryString}`,
    auth: { strategy: 'session', credentials },
    headers: {
      cookie:
        'cookiePolicy=' + Buffer.from('{"analytics":false}').toString('base64')
    }
  })

  globalJsdom(payload)

  const declarationRow1 = getByRole(document.body, 'row', {
    name: '1 0304719030 FROZEN MSC A COD FILLETS 17088.98 CHEDA.GB.2025.0000001 Yes HMI - SMS Release - CHED cancelled'
  })
  const notificationRow1 = getByRole(document.body, 'row', {
    name: '2 0202 Dog Chew 4618.35 POAO Decision not given'
  })

  window.history.pushState({}, 'test', `?${queryString}`)
  initFilters()

  const [
    declarationMatchFilter,
    declarationDecisionFilter,
    declarationAuthorityFilter,
    notificationAuthorityFilter
  ] = getAllByRole(document.body, 'combobox')

  const [resetDeclaration, resetNotification] = getAllByRole(
    document.body,
    'button'
  )

  expect(declarationRow1.hasAttribute('hidden')).toBe(true)
  await user.selectOptions(declarationAuthorityFilter, 'HMI')
  expect(declarationRow1.hasAttribute('hidden')).toBe(false)
  await user.selectOptions(declarationAuthorityFilter, 'APHA')
  expect(declarationRow1.hasAttribute('hidden')).toBe(true)

  await user.click(resetDeclaration)
  expect(declarationRow1.hasAttribute('hidden')).toBe(false)

  await user.selectOptions(declarationMatchFilter, 'false')
  expect(declarationRow1.hasAttribute('hidden')).toBe(true)
  await user.selectOptions(declarationMatchFilter, 'true')
  expect(declarationRow1.hasAttribute('hidden')).toBe(false)

  await user.selectOptions(declarationDecisionFilter, 'Hold')
  expect(declarationRow1.hasAttribute('hidden')).toBe(true)
  await user.selectOptions(declarationDecisionFilter, 'Release')
  expect(declarationRow1.hasAttribute('hidden')).toBe(false)
  await user.selectOptions(declarationDecisionFilter, '')
  expect(declarationRow1.hasAttribute('hidden')).toBe(false)

  expect(notificationRow1.hasAttribute('hidden')).toBe(true)
  await user.selectOptions(notificationAuthorityFilter, 'POAO')
  expect(notificationRow1.hasAttribute('hidden')).toBe(false)
  await user.selectOptions(notificationAuthorityFilter, 'HMI')
  expect(notificationRow1.hasAttribute('hidden')).toBe(true)

  await user.click(resetNotification)
  expect(notificationRow1.hasAttribute('hidden')).toBe(false)
})

test('handles H220 1% check', async () => {
  const h220Declaration = {
    customsDeclarations: [
      {
        movementReferenceNumber: '25GBABCDEFGHIJKLMN',
        clearanceRequest: {
          declarationUcr: '2GB432144356000-ABC12345Y1BHX',
          commodities: [
            {
              itemNumber: 1,
              taricCommodityCode: '3120232190',
              goodsDescription: 'CHICKEN 7000 KG',
              netMass: '7000',
              checks: [{ checkCode: 'H220', departmentCode: 'HMI' }],
              documents: null
            }
          ]
        },
        clearanceDecision: {
          items: [],
          results: [
            {
              itemNumber: 1,
              importPreNotification: null,
              documentReference: '',
              documentCode: null,
              checkCode: 'H220',
              decisionCode: 'X00',
              decisionReason: 'Needs a CHED',
              internalDecisionCode: 'E87'
            }
          ]
        },
        finalisation: null,
        updated: '2025-05-06T13:11:59.257Z'
      }
    ],
    importPreNotifications: []
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: h220Declaration })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=25GBABCDEFGHIJKLMN`,
    auth: {
      strategy: 'session',
      credentials
    },
    headers: {
      Cookie:
        'cookie_policy=' + Buffer.from('{"analytics":false}').toString('base64')
    }
  })

  globalJsdom(payload)

  const notificationRow = getByRole(document.body, 'row', {
    name: '1 3120232190 CHICKEN 7000 KG 7000 Requires CHED Needs a CHED No HMI - GMS No match - Selected for HMI GMS inspection'
  })

  expect(
    getByRole(notificationRow, 'tooltip', {
      name: 'Needs a CHED'
    })
  ).toBeInTheDocument()
})

test('redirects to search page if no results', async () => {
  const noResults = {
    customsDeclarations: [],
    importPreNotifications: []
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: noResults })

  const { statusCode, headers } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73Y'))

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('shows TRACES CHED placeholders when feature flag is enabled', async () => {
  config.set('isTracesChedsEnabled', true)
  const relatedImportDeclarationsWithTracesCheds = {
    ...relatedImportDeclarations,
    cheds: [
      createTracesChed('CHEDD.GB.2025.0000003', '2025-06-01T09:30:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarationsWithTracesCheds })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(
    getByRole(document.body, 'heading', { name: 'TRACES notification (CHED) details', level: 3 })
  ).toBeInTheDocument()
  expect(
    getByRole(document.body, 'group', { name: 'CHEDD.GB.2025.0000003' })
  ).toBeInTheDocument()
  const tracesChedDetails = getByRole(document.body, 'group', { name: 'CHEDD.GB.2025.0000003' })
  expect(tracesChedDetails).toHaveAttribute('open')
  expect(within(tracesChedDetails).getByText('CHED Status')).toBeInTheDocument()
  expect(within(tracesChedDetails).getByText('Salmo salar')).toBeInTheDocument()
  expect(within(tracesChedDetails).getByText('1000 KGM')).toBeInTheDocument()
  expect(within(tracesChedDetails).queryByText('3600 KGM')).not.toBeInTheDocument()
  expect(within(tracesChedDetails).queryByText('3700 KGM')).not.toBeInTheDocument()
  expect(within(tracesChedDetails).getByText('03019985')).toBeInTheDocument()
})

test('does not throw on load when TRACES CHEDs are shown and the MRN filter is still set up', async () => {
  config.set('isTracesChedsEnabled', true)
  const twoDeclarations = {
    customsDeclarations: [
      createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z'),
      createCustomsDeclaration('24GB0Z8WEJ9ZBTL73A', '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z')
    ],
    importPreNotifications,
    cheds: [
      createTracesChed('CHEDD.GB.2025.0000003', '2025-06-01T09:30:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: twoDeclarations })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  const tracesTable = document.querySelector('table.btms-traces-ched')

  expect(tracesTable).toBeInTheDocument()
  expect(tracesTable).not.toHaveClass('btms-notification')

  expect(() => initFilters()).not.toThrow()

  const mrnFilterWrapper = document.getElementById('timeline-filters-wrapper')

  expect(mrnFilterWrapper.hasAttribute('hidden')).toBe(false)
  expect(document.getElementById('timelineMrn').options.length).toBe(2)
})

test('keeps notification rows visible when they have no authority list', () => {
  globalJsdom()

  document.body.innerHTML = `
    <div id="notification-filters-wrapper" hidden>
      <form id="notification-filters">
        <div id="notification-reset"></div>
      </form>
    </div>
    <table class="btms-notification">
      <thead><tr><th>Item number</th></tr></thead>
      <tbody><tr id="notification-no-list"><td>No authority list</td></tr></tbody>
    </table>
    <div id="notification-levels-result-filters-wrapper" hidden>
      <form id="notification-levels-result-filters">
        <div id="notification-levels-result-reset"></div>
      </form>
    </div>
    <table class="btms-notification-levels-result">
      <thead><tr><th>Item number</th></tr></thead>
      <tbody><tr id="notification-levels-result-no-list"><td>No authority list</td></tr></tbody>
    </table>
  `

  initFilters()

  expect(document.getElementById('notification-no-list').hidden).toBe(false)
  expect(document.getElementById('notification-levels-result-no-list').hidden).toBe(false)
})

test('renders results page when only TRACES CHEDs are found and feature flag is enabled', async () => {
  config.set('isTracesChedsEnabled', true)
  const onlyTracesCheds = {
    customsDeclarations: [],
    importPreNotifications: [],
    cheds: [
      createTracesChed('CHEDP.GB.2025.0000002', '2025-07-02T10:00:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: onlyTracesCheds })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload, statusCode } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  expect(statusCode).toBe(200)

  globalJsdom(payload)

  expect(
    getByRole(document.body, 'group', { name: 'CHEDP.GB.2025.0000002' })
  ).toBeInTheDocument()
  expect(
    getByRole(document.body, 'heading', { name: 'TRACES notification (CHED) details', level: 3 })
  ).toBeInTheDocument()
})

test('redirects to search page when only TRACES CHEDs are found and feature flag is disabled', async () => {
  config.set('isTracesChedsEnabled', false)
  const onlyTracesCheds = {
    customsDeclarations: [],
    importPreNotifications: [],
    cheds: [
      createTracesChed('CHEDP.GB.2025.0000002', '2025-07-02T10:00:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: onlyTracesCheds })

  const { statusCode, headers } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('redirects to search page when a full TRACES CHED reference search returns a CHED and the feature flag is disabled', async () => {
  config.set('isTracesChedsEnabled', false)
  const onlyTracesCheds = {
    customsDeclarations: [],
    importPreNotifications: [],
    cheds: [
      createTracesChed('CHEDA.GB.2025.0000001', '2025-07-02T10:00:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: onlyTracesCheds })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { statusCode, headers } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=CHEDA.GB.2025.0000001`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('does not show TRACES CHED section when feature flag is disabled', async () => {
  config.set('isTracesChedsEnabled', false)
  const relatedImportDeclarationsWithTracesCheds = {
    ...relatedImportDeclarations,
    cheds: [
      createTracesChed('CHEDD.GB.2025.0000003', '2025-06-01T09:30:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarationsWithTracesCheds })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(
    queryByRole(document.body, 'heading', { name: 'TRACES notification (CHED) details' })
  ).not.toBeInTheDocument()
  expect(
    queryByRole(document.body, 'group', { name: 'CHEDD.GB.2025.0000003' })
  ).not.toBeInTheDocument()
})

test.each([
  { documentStatusCode: '1', status: 'New', expectedDecision: 'Decision not given' },
  { documentStatusCode: '42', status: 'In progress', expectedDecision: 'Decision not given' },
  { documentStatusCode: '70', status: 'Validated', expectedDecision: 'Acceptable for free circulation' }
])('shows "$expectedDecision" on commodity rows of a TRACES CHED matched to an MRN when its status is $status', async ({ documentStatusCode, expectedDecision }) => {
  config.set('isTracesChedsEnabled', true)

  const relatedImportDeclarationsWithTracesChed = {
    customsDeclarations: [createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z')],
    importPreNotifications: [],
    goodsVehicleMovements: [],
    cheds: [
      createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z', documentStatusCode)
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarationsWithTracesChed })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('CHEDA.GB.2025.0000001'))

  globalJsdom(payload)

  const tracesChedDetails = getByRole(document.body, 'group', { name: 'CHEDA.GB.2025.0000001' })
  const decisionCell = within(tracesChedDetails).getAllByRole('cell')[5]
  expect(decisionCell).toHaveTextContent(expectedDecision)
})

test('shows linked customs declarations for a TRACES CHED search when feature flag is enabled', async () => {
  config.set('isTracesChedsEnabled', true)

  const relatedImportDeclarationsWithTracesCheds = {
    ...relatedImportDeclarations,
    cheds: [
      createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarationsWithTracesCheds })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('CHEDA.GB.2025.0000001'))

  globalJsdom(payload)

  expect(
    getAllByRole(document.body, 'group', { name: 'CHEDA.GB.2025.0000001' })
  ).toHaveLength(2)
  expect(
    getByRole(document.body, 'group', { name: '24GB0Z8WEJ9ZBTL73B' })
  ).toBeInTheDocument()
})

test.each([
  { tracesChedsEnabled: false, quantityStatusEnabled: true },
  { tracesChedsEnabled: true, quantityStatusEnabled: false },
  { tracesChedsEnabled: false, quantityStatusEnabled: false }
])(
  'hides the Quantity status column when the TRACES CHEDs flag is $tracesChedsEnabled and the quantity status flag is $quantityStatusEnabled',
  async ({ tracesChedsEnabled, quantityStatusEnabled }) => {
    config.set('isTracesChedsEnabled', tracesChedsEnabled)
    config.set('isQuantityStatusEnabled', quantityStatusEnabled)

    wreck.get
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({
        payload: {
          ...relatedImportDeclarations,
          cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')],
          chedReservations: [
            {
              reservation: {
                chedId: 'CHEDA.GB.2025.0000001',
                mrn: '24GB0Z8WEJ9ZBTL73B',
                status: 'Reserved',
                timestamp: '2025-06-01T09:30:00.000Z',
                commodities: []
              }
            }
          ]
        }
      })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })

    const server = await initialiseServer()
    const credentials = await setupAuthedUserSession(server)

    const { payload } = await server.inject({
      method: 'get',
      url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73B`,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    globalJsdom(payload)

    const reservationFetches = wreck.get.mock.calls.filter(([url]) => url.includes('_24GB0Z8WEJ9ZBTL73B'))
    expect(reservationFetches).toHaveLength(quantityStatusEnabled ? 1 : 0)

    const table = document.querySelector('table.btms-declaration')

    expect(getByRole(table, 'columnheader', { name: 'Commodity code' })).toBeInTheDocument()
    expect(queryByRole(table, 'columnheader', { name: 'Quantity status' })).not.toBeInTheDocument()
  }
)

describe('Quantity status column (flag on)', () => {
  beforeEach(() => {
    config.set('isTracesChedsEnabled', true)
    config.set('isQuantityStatusEnabled', true)
  })

  const injectSearchResult = async (payload) => {
    wreck.get
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({ payload })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })

    const server = await initialiseServer()
    const credentials = await setupAuthedUserSession(server)

    const { payload: html } = await server.inject({
      method: 'get',
      url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73B`,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    globalJsdom(html)

    return document.querySelector('table.btms-declaration')
  }

  const tracesChedResponse = (chedReservations) => ({
    ...relatedImportDeclarations,
    cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')],
    chedReservations
  })

  test('renders the Quantity status column header', async () => {
    const table = await injectSearchResult(tracesChedResponse([reservation('Reserved')]))

    expect(getByRole(table, 'columnheader', { name: 'Quantity status' })).toBeInTheDocument()
  })

  test.each([
    {
      name: 'a Reserved reservation renders Reserved in yellow',
      reservations: [reservation('Reserved')],
      rowName: /FROZEN MSC A COD FILLETS/,
      expected: 'Reserved',
      expectedClass: 'govuk-tag--yellow'
    },
    {
      name: 'a Consumed reservation renders Consumed in green',
      reservations: [reservation('Consumed')],
      rowName: /FROZEN MSC A COD FILLETS/,
      expected: 'Consumed',
      expectedClass: 'govuk-tag--green'
    },
    {
      name: 'a TRACES CHED with no matching reservation renders Unreserved in grey',
      reservations: [reservation('Reserved', { mrn: '24GB0Z8WEJ9ZBTL73C' })],
      rowName: /FROZEN MSC A COD FILLETS/,
      expected: 'Unreserved',
      expectedClass: 'govuk-tag--grey'
    },
    {
      name: 'a declaration whose CHED is not a TRACES CHED renders a blank cell',
      reservations: [reservation('Reserved', { mrn: '24GB0Z8WEJ9ZBTL73C' })],
      rowName: /CHEDP.GB.2025.0000002/,
      expected: ''
    }
  ])('$name', async ({ reservations, rowName, expected, expectedClass }) => {
    const table = await injectSearchResult(tracesChedResponse(reservations))

    const statusCell = within(getByRole(table, 'row', { name: rowName })).getAllByRole('cell')[4]

    expect(statusCell.textContent.trim()).toBe(expected)

    if (expectedClass) {
      expect(statusCell.querySelector('strong')).toHaveClass(expectedClass)
    }
  })

  test('shows the status on TRACES rows and a blank cell on IPAFFS rows when a declaration has both', async () => {
    const table = await injectSearchResult(tracesChedResponse([reservation('Reserved')]))

    const tracesRow = getByRole(table, 'row', { name: /FROZEN MSC A COD FILLETS/ })
    const ipaffsRow = getByRole(table, 'row', { name: /FROZEN MSC HADDOCK FILLETS/ })

    expect(within(tracesRow).getAllByRole('cell')[4].textContent.trim()).toBe('Reserved')
    expect(within(ipaffsRow).getAllByRole('cell')[4].textContent.trim()).toBe('')
  })

  test('with IPAFFS CHEDs only, the Quantity status column is not shown', async () => {
    const table = await injectSearchResult(relatedImportDeclarations)

    expect(getByRole(table, 'columnheader', { name: 'Commodity code' })).toBeInTheDocument()
    expect(queryByRole(table, 'columnheader', { name: 'Quantity status' })).not.toBeInTheDocument()
  })
})

test('shows a blank Quantity status cell when there is no quantity status record', async () => {
  config.set('isTracesChedsEnabled', true)
  config.set('isQuantityStatusEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({
      payload: {
        ...relatedImportDeclarations,
        cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')]
      }
    })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73B`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  globalJsdom(payload)

  const table = document.querySelector('table.btms-declaration')
  const noMatchRow = getByRole(table, 'row', { name: /CHEDP.BB.2025.NOMATCH/ })

  expect(within(noMatchRow).getAllByRole('cell')[4].textContent.trim()).toBe('')
})

test('shows the Quantity status column on all tabs', async () => {
  config.set('isTracesChedsEnabled', true)
  config.set('isQuantityStatusEnabled', true)

  const levelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E99',
            mode: 'Active'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E20',
            mode: 'Passive'
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({
      payload: {
        customsDeclarations: levelNoMatchDeclarations,
        importPreNotifications,
        cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')]
      }
    })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const authedUser = createAuthedUser(undefined, 'entraId')
  authedUser.scope = ['admin']

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73A`,
    auth: {
      strategy: 'session',
      credentials: {
        ...authedUser
      }
    }
  })

  globalJsdom(payload)

  expect(document.querySelector('table.btms-declaration thead')).toHaveTextContent('Quantity status')
  expect(document.querySelector('table.btms-declaration-levels-result thead')).toHaveTextContent('Quantity status')
})

test('redirects to search page when a TRACES CHED search returns no results', async () => {
  config.set('isTracesChedsEnabled', true)

  const noResults = {
    customsDeclarations: [],
    importPreNotifications: [],
    goodsVehicleMovements: [],
    cheds: [],
    chedReservations: []
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: noResults })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { statusCode, headers } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=CHEDA.GB.2025.0000001`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('shows no matching TRACES CHEDs message for an MRN search when no TRACES CHEDs are associated', async () => {
  config.set('isTracesChedsEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedImportDeclarations })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  expect(payload).toContain('24GB0Z8WEJ9ZBTL73B')
  globalJsdom(payload)
  expect(
    queryByText(document.body, 'There are no matching TRACES pre-notification (CHED) details')
  ).toBeInTheDocument()
})

const createLevelNoMatchDeclaration = (internalDecisionCode, documentReference) => ({
  movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
  clearanceRequest: {
    declarationUcr: '1GB126344356000-ABC35932Y1BHX',
    commodities: [
      {
        itemNumber: 1,
        taricCommodityCode: '0304719030',
        goodsDescription: 'FROZEN MSC A COD FILLETS',
        netMass: '17088.98',
        supplementaryUnits: 0,
        documents: [
          {
            documentReference,
            documentCode: 'N002'
          }
        ],
        checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
      }
    ]
  },
  clearanceDecision: {
    results: [
      {
        itemNumber: 1,
        checkCode: 'H218',
        decisionCode: 'X00',
        documentReference,
        internalDecisionCode: 'E99',
        mode: 'Active'
      },
      {
        itemNumber: 1,
        checkCode: 'H218',
        decisionCode: 'X00',
        documentReference,
        internalDecisionCode,
        mode: 'Passive'
      }
    ]
  },
  finalisation: {
    finalState: '0',
    isManualRelease: false
  },
  updated: '2025-05-06T13:11:59.257Z'
})

test('shows the TRACES CHED section on the L2/L3 matching tab when a CHED is associated', async () => {
  config.set('isTracesChedsEnabled', true)
  const declarationsWithLevelNoMatchAndTracesChed = {
    customsDeclarations: [
      createLevelNoMatchDeclaration(HIGHER_LEVEL_DECISION_CODE.COMMODITY_CODE_CHECK, 'CHEDA.GB.2025.0000001')
    ],
    importPreNotifications: [],
    cheds: [
      createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithLevelNoMatchAndTracesChed })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedAdminUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73A`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  globalJsdom(payload)

  const levelsPanel = document.body.querySelector('#levels-view')
  expect(levelsPanel).not.toBeNull()
  expect(
    getByRole(levelsPanel, 'heading', { name: 'TRACES notification (CHED) details', level: 3 })
  ).toBeInTheDocument()
  const tracesChedDetails = getByRole(levelsPanel, 'group', { name: 'CHEDA.GB.2025.0000001' })
  expect(tracesChedDetails).toBeInTheDocument()
  expect(within(tracesChedDetails).getByText('Salmo salar')).toBeInTheDocument()
  expect(within(tracesChedDetails).getByText('1000 KGM')).toBeInTheDocument()
})

test('shows the TRACES CHED empty state on the L2/L3 matching tab when no CHEDs are associated', async () => {
  config.set('isTracesChedsEnabled', true)
  const declarationsWithLevelNoMatch = {
    customsDeclarations: [
      createLevelNoMatchDeclaration(HIGHER_LEVEL_DECISION_CODE.COMMODITY_CODE_CHECK, 'CHEDA.GB.2025.0000001')
    ],
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithLevelNoMatch })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedAdminUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73A`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  globalJsdom(payload)

  const levelsPanel = document.body.querySelector('#levels-view')
  expect(levelsPanel).not.toBeNull()
  expect(
    getByRole(levelsPanel, 'heading', { name: 'TRACES notification (CHED) details', level: 3 })
  ).toBeInTheDocument()
  expect(
    queryByText(levelsPanel, 'There are no matching TRACES pre-notification (CHED) details')
  ).toBeInTheDocument()
})

test('redirects to search page for missing search', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })

  const { statusCode, headers } = await injectSearchResult(searchResultUrl(''))

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('redirects to search page for incorrect search', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })

  const { statusCode, headers } = await injectSearchResult(searchResultUrl('NOT_SEARCHABLE'))

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test('redirect non authorised requests', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })

  const server = await initialiseServer()

  const { statusCode } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73Y`
  })

  expect(statusCode).toBe(302)
})

test('handles upstream errors', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockRejectedValueOnce(new Error('boom'))

  const { statusCode, payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73Y'))

  globalJsdom(payload)

  expect(statusCode).toBe(500)

  expect(
    getByRole(document.body, 'heading', {
      name: 'Sorry, there is a problem with this service'
    })
  ).toBeInTheDocument()
})

test('redirects to search page if GMR search term', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })

  const { statusCode, headers } = await injectSearchResult(searchResultUrl('GMRA00000AB1'))

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test.each([
  { searchTerm: '24GB0Z8WEJ9ZBTL73A', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73A', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73C', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73B', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: '24GB0Z8WEJ9ZBTL73B', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73B', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73C', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: '24GB0Z8WEJ9ZBTL73C', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73C', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73B', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: '1GB126344356000-ABC35932Y1BHA', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73A', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73C', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73B', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: '1GB126344356000-ABC35932Y1BHB', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73B', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73C', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: '1GB126344356000-ABC35932Y1BHC', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73C', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73B', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: 'CHEDP.GB.2025.0000001', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73C', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73B', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000001', expectedSecondChed: 'CHEDP.GB.2025.0000003', expectedThirdChed: 'CHEDP.GB.2025.0000002' },
  { searchTerm: 'CHEDP.GB.2025.0000002', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73C', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73B', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000002', expectedSecondChed: 'CHEDP.GB.2025.0000003', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
  { searchTerm: 'CHEDP.GB.2025.0000003', expectedFirstMrn: '24GB0Z8WEJ9ZBTL73C', expectedSecondMrn: '24GB0Z8WEJ9ZBTL73B', expectedThirdMrn: '24GB0Z8WEJ9ZBTL73A', expectedFirstChed: 'CHEDP.GB.2025.0000003', expectedSecondChed: 'CHEDP.GB.2025.0000002', expectedThirdChed: 'CHEDP.GB.2025.0000001' },
])('Search results ordered with matching Customs Declaration or Import Pre Notification first, and the remaining Customs Declarations and related Import Pre Notifications ordered descending by updated date', async (options) => {
  const dataApiResults = {
    customsDeclarations: [
      createCustomsDeclaration('24GB0Z8WEJ9ZBTL73A', '1GB126344356000-ABC35932Y1BHA', '2025-01-01T09:00:00.000Z'),
      createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '1GB126344356000-ABC35932Y1BHB', '2025-02-02T09:00:00.000Z'),
      createCustomsDeclaration('24GB0Z8WEJ9ZBTL73C', '1GB126344356000-ABC35932Y1BHC', '2025-02-02T10:00:00.000Z')
    ],
    importPreNotifications: [
      createImportPreNotification('CHEDP.GB.2025.0000001', 'CVEDP', 'VALIDATED', '2025-01-01T09:00:00.000Z', '1', '0101', 'Dog Chew', '100'),
      createImportPreNotification('CHEDP.GB.2025.0000002', 'CVEDP', 'VALIDATED', '2025-02-02T09:00:00.000Z', '1', '0101', 'Dog Chew', '100'),
      createImportPreNotification('CHEDP.GB.2025.0000003', 'CVEDP', 'VALIDATED', '2025-02-02T10:00:00.000Z', '1', '0101', 'Dog Chew', '100'),
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: dataApiResults })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload, headers } = await injectSearchResultWithCookie(searchResultUrl(`${options.searchTerm}`))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  const summarySections = document.body.querySelectorAll('.govuk-details.btms-details')

  expect(summarySections[0].getAttribute('aria-label')).toBe(options.expectedFirstMrn)
  expect(summarySections[1].getAttribute('aria-label')).toBe(options.expectedSecondMrn)
  expect(summarySections[2].getAttribute('aria-label')).toBe(options.expectedThirdMrn)
  expect(summarySections[3].getAttribute('aria-label')).toBe(options.expectedFirstChed)
  expect(summarySections[4].getAttribute('aria-label')).toBe(options.expectedSecondChed)
  expect(summarySections[5].getAttribute('aria-label')).toBe(options.expectedThirdChed)
})

test.each([
  {
    expectGmrLink: true,
    goodsVehicleMovements: [
      createGmr('GMRA00000AB1', '24GB0Z8WEJ9ZBTL73A')
    ]
  },
  {
    expectGmrLink: false,
    goodsVehicleMovements: []
  }
])('Links to GMR if related', async (options) => {
  const dataApiResults = {
    customsDeclarations: [createCustomsDeclaration('24GB0Z8WEJ9ZBTL73A', '1GB126344356000-ABC35932Y1BHA', '2025-01-01T09:00:00.000Z')],
    importPreNotifications: [],
    goodsVehicleMovements: options.goodsVehicleMovements
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: dataApiResults })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload, headers } = await injectSearchResultWithCookie(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  if (options.expectGmrLink) {
    expect(getByRole(document.body, 'link', { name: 'GMRA00000AB1' })).toHaveAttribute('href', '/gmr-search-result?searchTerm=GMRA00000AB1')
  } else {
    expect(queryByRole(document.body, 'link', { name: 'GMRA00000AB1' })).not.toBeInTheDocument()
  }
})

test.each([
  {
    shouldShowLevel2BannerText: true,
    shouldShowLevel3BannerText: false,
    higherLevelDecisionCode: 'X00',
    higherLevelInternalDecisionCode: 'E20',
    ruleLevel: 2,
    ruleName: 'CommodityCodeDecisionRule'
  },
  {
    shouldShowLevel2BannerText: false,
    shouldShowLevel3BannerText: true,
    higherLevelDecisionCode: 'X00',
    higherLevelInternalDecisionCode: 'E30',
    ruleLevel: 3,
    ruleName: 'CommodityQuantityCheckDecisionRule'
  },
  {
    shouldShowLevel2BannerText: false,
    shouldShowLevel3BannerText: true,
    higherLevelDecisionCode: 'X00',
    higherLevelInternalDecisionCode: 'E31',
    ruleLevel: 3,
    ruleName: 'CommodityQuantityCheckDecisionRule'
  },
  {
    shouldShowLevel2BannerText: false,
    shouldShowLevel3BannerText: false,
    higherLevelDecisionCode: 'H01',
    higherLevelInternalDecisionCode: 'C03',
    ruleLevel: 3,
    ruleName: 'CommodityQuantityCheckDecisionRule'
  }
])('Should show relevant banner text, Tab link and No Match Results for Levels', async (options) => {
  const levelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'H01',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'H01',
            mode: 'Active',
            level: 1,
            ruleName: "InspectionRequiredDecisionRule"
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: options.higherLevelDecisionCode,
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: options.higherLevelInternalDecisionCode,
            mode: 'Passive',
            level: options.ruleLevel,
            ruleName: options.ruleName
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  const declarationsWithLevelNoMatch = {
    customsDeclarations: levelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithLevelNoMatch })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const authedUser = createAuthedUser(undefined, 'entraId')
  authedUser.scope = ['admin']

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73A`,
    auth: {
      strategy: 'session',
      credentials: {
        ...authedUser
      }
    },
    headers: {
      cookie:
        'cookiePolicy=' + Buffer.from('{"analytics": "no"}').toString('base64')
    }
  })

  globalJsdom(payload)
  initFilters()

  const level2BannerText = queryByText(document.body, 'If level 2 matching was applied, this declaration would not be released. At least one commodity code on this customs declaration is not listed on the CHED.')
  if (options.shouldShowLevel2BannerText) {
    expect(level2BannerText).toBeInTheDocument()
  } else {
    expect(level2BannerText).not.toBeInTheDocument()
  }

  const level3BannerText = queryByText(document.body, 'If level 3 matching was applied, this declaration would not be released. The declared weight or quantity on at least one item does not match the CHED.')
  if (options.shouldShowLevel3BannerText) {
    expect(level3BannerText).toBeInTheDocument()
  } else {
    expect(level3BannerText).not.toBeInTheDocument()
  }

  if (options.shouldShowLevel2BannerText || options.shouldShowLevel3BannerText) {
    expect(
      queryByRole(document.body, 'link', { name: 'View L2/L3 result' })
    ).toBeInTheDocument()

    const noMatchStatus = document.body.querySelector('.btms-declaration-levels-result tbody tr td strong.govuk-tag--red')

    if (options.higherLevelInternalDecisionCode === 'E20') {
      expect(noMatchStatus).toBeInTheDocument()
      expect(noMatchStatus.innerHTML).toContain('No')
      const commodityCodeErrorHighlighted = document.body.querySelector('.btms-declaration-levels-result tbody tr td div.btms-no-match')
      expect(commodityCodeErrorHighlighted).toBeInTheDocument()
      expect(queryByText(document.body, 'No match - Incorrect commodity code'))
        .toBeInTheDocument()
      const hoverText = document.body.querySelector('.btms-details__tooltip--description')
      expect(hoverText).toBeInTheDocument()
      expect(hoverText.innerHTML).toBe(`Commodity code <strong>${levelNoMatchDeclarations[0].clearanceRequest.commodities[0].taricCommodityCode}</strong> cannot be found on CHEDA.GB.2025.0000001. Check that the commodity code is correct.`)
    }

    if (options.higherLevelInternalDecisionCode === 'E30') {
      expect(noMatchStatus).toBeInTheDocument()
      expect(noMatchStatus.innerHTML).toContain('No')
      const weightErrorHighlighted = document.body.querySelector('.btms-declaration-levels-result tbody tr td div.btms-no-match')
      expect(weightErrorHighlighted).toBeInTheDocument()
      expect(queryByText(document.body, 'No match - Incorrect net weight'))
        .toBeInTheDocument()
      const hoverText = document.body.querySelector('.btms-details__tooltip--description')
      expect(hoverText).toBeInTheDocument()
      expect(hoverText.innerHTML).toBe(`The declared quantity/weight (<strong>17088.98</strong>) does not match document reference ${levelNoMatchDeclarations[0].clearanceRequest.commodities[0].documents[0].documentReference}.`)
    }

    if (options.higherLevelInternalDecisionCode === 'E31') {
      expect(noMatchStatus).toBeInTheDocument()
      expect(noMatchStatus.innerHTML).toContain('No')
      const quantityErrorHighlighted = document.body.querySelector('.btms-declaration-levels-result tbody tr td div.btms-no-match')
      expect(quantityErrorHighlighted).toBeInTheDocument()
      expect(queryByText(document.body, 'No match - Incorrect quantity'))
        .toBeInTheDocument()
      const hoverText = document.body.querySelector('.btms-details__tooltip--description')
      expect(hoverText).toBeInTheDocument()
      expect(hoverText.innerHTML).toBe(`The declared quantity/weight (<strong>17088.98</strong>) does not match document reference ${levelNoMatchDeclarations[0].clearanceRequest.commodities[0].documents[0].documentReference}.`)
    }
  } else {
    expect(
      queryByRole(document.body, 'link', { name: 'View L2/L3 result' })
    ).not.toBeInTheDocument()
    expect(queryByText(document.body, 'No match - Incorrect commodity code')).not.toBeInTheDocument()
    expect(queryByText(document.body, 'No match - Incorrect net weight')).not.toBeInTheDocument()
    expect(queryByText(document.body, 'No match - Incorrect quantity')).not.toBeInTheDocument()
  }
})

test.each([
  {
    authProvider: 'entraId',
    scope: ['admin'],
    shouldShowBannerAndTab: true,
    expectedTabCount: 4
  },
  {
    authProvider: 'entraId',
    scope: [],
    shouldShowBannerAndTab: false,
    expectedTabCount: 2
  },
  {
    authProvider: 'defraId',
    scope: null,
    shouldShowBannerAndTab: false,
    expectedTabCount: 2
  },
  {
    authProvider: 'entraId',
    scope: ['private_beta'],
    shouldShowBannerAndTab: true,
    expectedTabCount: 3
  }
])('Level Matching banner and Tab visibility is "$shouldShowBannerAndTab" when user scopes is "$scope"', async ({ authProvider, scope, shouldShowBannerAndTab, expectedTabCount }) => {
  const levelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E99',
            mode: 'Active'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E20',
            mode: 'Passive'
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    },
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73B',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000002',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E99',
            mode: 'Active'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E30',
            mode: 'Passive'
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  const declarationsWithLevelNoMatch = {
    customsDeclarations: levelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithLevelNoMatch })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const authedUser = createAuthedUser(undefined, authProvider)
  if (scope) {
    authedUser.scope = scope
  }

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73B`,
    auth: {
      strategy: 'session',
      credentials: {
        ...authedUser
      }
    },
    headers: {
      cookie:
        'cookiePolicy=' + Buffer.from('{"analytics": "no"}').toString('base64')
    }
  })

  globalJsdom(payload)
  initFilters()

  const tabLinks = Array.from(document.body.querySelectorAll('.govuk-tabs__tab')).map(tab => tab.href)

  if (shouldShowBannerAndTab) {
    expect(
      getByRole(document.body, 'region', {
        name: 'Important'
      })
    ).toBeInTheDocument()
    expect(tabLinks.length).toBe(expectedTabCount)
    expect(tabLinks.some(tabLink => tabLink.endsWith('#levels-view'))).toBeTruthy()
  } else {
    expect(
      queryByRole(document.body, 'region', {
        name: 'Important'
      })
    ).not.toBeInTheDocument()
    expect(
      document.body.querySelector('#tab_levels-view')
    ).not.toBeInTheDocument()
    expect(tabLinks.length).toBe(expectedTabCount)
    expect(tabLinks.some(tabLink => tabLink.endsWith('#levels-view'))).toBeFalsy()
  }
})

test('handles CHEDs in amend and modify status', async () => {
  const amendModifyImportPreNotifications = [
    createImportPreNotification('CHEDP.GB.2025.0000002', 'CVEDP', 'AMEND', '2025-04-22T16:55:17.330Z', '2', '0202', 'Dog Chew', '4618.35'),
    createImportPreNotification('CHEDA.GB.2025.0000001', 'CVEDA', 'MODIFY', '2025-04-22T16:55:17.330Z', '1', '0101', 'Equus asinus', '2')
  ]

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: { customsDeclarations, importPreNotifications: amendModifyImportPreNotifications } })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload, headers } = await injectSearchResultWithCookie(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  const amendNotification = getByRole(document.body, 'group', {
    name: 'CHEDP.GB.2025.0000002'
  })
  expect(amendNotification).toBeInTheDocument()
  const amendInsetText = amendNotification.querySelector(".govuk-inset-text")
  expect(amendInsetText).toBeInTheDocument()
  expect(amendInsetText).toHaveTextContent("The IPAFFS notification is currently in an 'Amend' status, so item information cannot be shown. Once the notification has been updated the item information will be displayed here.")

  const modifyNotification = getByRole(document.body, 'group', {
    name: 'CHEDA.GB.2025.0000001'
  })
  expect(modifyNotification).toBeInTheDocument()
  const modifyInsetText = modifyNotification.querySelector(".govuk-inset-text")
  expect(modifyInsetText).toBeInTheDocument()
  expect(modifyInsetText).toHaveTextContent("The IPAFFS notification is currently in a 'Modify' status, so item information cannot be shown. Once the notification has been updated the item information will be displayed here.")
})

test.each(
  [
    {
      decisionCode: 'E20',
      decisionText: 'No match - Incorrect commodity code'
    },
    {
      decisionCode: 'E30',
      decisionText: 'No match - Incorrect net weight'
    },
    {
      decisionCode: 'E31',
      decisionText: 'No match - Incorrect quantity'
    }
  ]
)('Should show repeated decision for multi authority declarations', async (options) => {
  const levelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '08101000',
            goodsDescription: 'Strawberries',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDPP.GB.2025.0000001',
                documentCode: 'C085'
              }
            ],
            checks: [
              {
                checkCode: 'H218',
                departmentCode: 'HMI'
              },
              {
                checkCode: 'H219',
                departmentCode: 'PHSI'
              }
            ]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'H01',
            documentReference: 'CHEDPP.GB.2025.0000001',
            internalDecisionCode: 'H01',
            mode: 'Active',
            level: 1,
            ruleName: "InspectionRequiredDecisionRule"
          },
          {
            itemNumber: 1,
            checkCode: 'H219',
            decisionCode: 'H01',
            documentReference: 'CHEDPP.GB.2025.0000001',
            internalDecisionCode: 'H01',
            mode: 'Active',
            level: 1,
            ruleName: "InspectionRequiredDecisionRule"
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'H01',
            documentReference: 'CHEDPP.GB.2025.0000001',
            internalDecisionCode: options.decisionCode,
            mode: 'Passive',
            level: 2,
            ruleName: "CommodityCodeDecisionRule"
          },
          {
            itemNumber: 1,
            checkCode: 'H219',
            decisionCode: 'H01',
            documentReference: 'CHEDPP.GB.2025.0000001',
            internalDecisionCode: options.decisionCode,
            mode: 'Passive',
            level: 2,
            ruleName: "CommodityCodeDecisionRule"
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]


  const declarationsWithLevelNoMatch = {
    customsDeclarations: levelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithLevelNoMatch })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const authedUser = createAuthedUser(undefined, 'entraId')
  authedUser.scope = ['admin']

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73A`,
    auth: {
      strategy: 'session',
      credentials: {
        ...authedUser
      }
    },
    headers: {
      cookie:
        'cookiePolicy=' + Buffer.from('{"analytics": "no"}').toString('base64')
    }
  })

  globalJsdom(payload)
  initFilters()

  const noMatchDecisions = Array.from(document.body.querySelectorAll('table.btms-declaration-levels-result tbody tr td:last-child')).map(tableCell => tableCell.innerHTML)
  expect(noMatchDecisions.length).toBe(2)
  expect(noMatchDecisions.every(decisionText => decisionText.includes(options.decisionText))).toBeTruthy()
})

test.each([
  {
    internalDecisionCode: 'E40',
    unsuccessfulReason: 'An unknown reservation error has occurred.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E41',
    unsuccessfulReason: 'The commodity code on the customs declaration does not match the commodity code on the CHED. Update the customs declaration or CHED so the commodity codes match.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E42',
    unsuccessfulReason: 'The CHED status does not allow its quantity to be reserved. Check the CHED in TRACES and update it as required.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E43',
    unsuccessfulReason: 'The customs declaration is attempting to reserve more than the quantity available on the CHED. Amend the quantity on the customs declaration.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E44',
    unsuccessfulReason: 'The quantity has already been consumed for this customs declaration and CHED. Update the customs declaration with a new CHED reference.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E45',
    unsuccessfulReason: 'A CHED line number included in the reservation request does not correspond to a line that exists on the CHED. Contact the National Clearance Hub.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E46',
    unsuccessfulReason: 'The unit of measure on the customs declaration and CHED do not match. Update a document so the units of measure align.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E47',
    unsuccessfulReason: 'Due to a technical issue TRACES cannot run its automated calculation checks. Contact the National Clearance Hub.',
    level4Rule: 'Passive',
    expectedMatchIndicator: 'Yes',
    expectedDecision: 'Release'
  },
  {
    internalDecisionCode: 'E40',
    unsuccessfulReason: 'An unknown reservation error has occurred.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - Unknown reservation error'
  },
  {
    internalDecisionCode: 'E41',
    unsuccessfulReason: 'The commodity code on the customs declaration does not match the commodity code on the CHED. Update the customs declaration or CHED so the commodity codes match.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - reservation commodity code mismatch'
  },
  {
    internalDecisionCode: 'E42',
    unsuccessfulReason: 'The CHED status does not allow its quantity to be reserved. Check the CHED in TRACES and update it as required.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - CHED status prevents reservation'
  },
  {
    internalDecisionCode: 'E43',
    unsuccessfulReason: 'The customs declaration is attempting to reserve more than the quantity available on the CHED. Amend the quantity on the customs declaration.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - Insufficient quantity'
  },
  {
    internalDecisionCode: 'E44',
    unsuccessfulReason: 'The quantity has already been consumed for this customs declaration and CHED. Update the customs declaration with a new CHED reference.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - quantity already consumed'
  },
  {
    internalDecisionCode: 'E45',
    unsuccessfulReason: 'A CHED line number included in the reservation request does not correspond to a line that exists on the CHED. Contact the National Clearance Hub.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - reservation line number mismatch'
  },
  {
    internalDecisionCode: 'E46',
    unsuccessfulReason: 'The unit of measure on the customs declaration and CHED do not match. Update a document so the units of measure align.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - unit of measure mismatch'
  },
  {
    internalDecisionCode: 'E47',
    unsuccessfulReason: 'Due to a technical issue TRACES cannot run its automated calculation checks. Contact the National Clearance Hub.',
    level4Rule: 'Active',
    expectedMatchIndicator: 'No',
    expectedDecision: 'No match - quantity management unavailable'
  }
])('Should show Unsuccessful Quantity Status, Match indicator "$expectedMatchIndicator" and Decision text when Quantity Reservation is unsuccessful and Level 4 Rule is "$level4Rule"',
  async ({internalDecisionCode, unsuccessfulReason, level4Rule, expectedMatchIndicator, expectedDecision}) => {
  config.set('isTracesChedsEnabled', true)
  config.set('isQuantityStatusEnabled', true)

  const customsDeclaration = createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z')
  customsDeclaration.clearanceDecision.results[0].decisionCode = level4Rule === 'Active' ? 'X00' : 'C03'
  customsDeclaration.clearanceDecision.results[0].internalDecisionCode = level4Rule === 'Active' ? internalDecisionCode : null
  customsDeclaration.clearanceDecision.results[0].mode = 'Active'

  if (level4Rule === 'Passive') {
    customsDeclaration.clearanceDecision.results.push({
      ...customsDeclaration.clearanceDecision.results[0],
      decisionCode: 'X00',
      internalDecisionCode,
      mode: 'Passive'
    })
  }

  const chedReservation = reservation('Unsuccessful')

  const relatedQuantityManagementRecords = {
    customsDeclarations: [customsDeclaration],
    importPreNotifications: [],
    goodsVehicleMovements: [],
    transitImportPreNotifications: [],
    cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')],
    chedReservations: [chedReservation]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: relatedQuantityManagementRecords })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=24GB0Z8WEJ9ZBTL73B`,
    auth: {
      strategy: 'session',
      credentials
    },
    headers: {
      cookie:
        'cookiePolicy=' + Buffer.from('{"analytics": "no"}').toString('base64')
    }
  })

  globalJsdom(payload)

  const declarationsTable = document.querySelector('table.btms-declaration')

  expect(getByRole(declarationsTable, 'columnheader', { name: 'Quantity status' })).toBeInTheDocument()

  const commodityRowCells = within(getByRole(declarationsTable, 'row', { name: /FROZEN MSC A COD FILLETS/ })).getAllByRole('cell')

  const statusCell = commodityRowCells[4]
  expect(statusCell.textContent.trim()).toContain('Unsuccessful')
  expect(statusCell.querySelector('strong')).toHaveClass('govuk-tag--red')
  const tooltip = statusCell.querySelector('[role=tooltip]')
  expect(tooltip).toBeInTheDocument()
  expect(tooltip.textContent).toBe(unsuccessfulReason)

  const matchStatusCell = commodityRowCells[6]
  expect(matchStatusCell.textContent.trim()).toBe(expectedMatchIndicator)

  const decisionCell = commodityRowCells[8]
  expect(decisionCell.textContent.trim()).toContain(expectedDecision)
})

test.each([
  {
    ruleLevel: 2,
    ruleName: 'CommodityCodeDecisionRule',
    activeInternalDecisionCode: 'E20',
    expectedDecision: 'No match - Incorrect commodity code',
    expectedDecisionTooltip: 'Commodity code <strong>0304719030</strong> cannot be found on CHEDA.GB.2025.0000001. Check that the commodity code is correct.'
  },
  {
    ruleLevel: 3,
    ruleName: 'CommodityQuantityCheckDecisionRule',
    activeInternalDecisionCode: 'E30',
    expectedDecision: 'No match - Incorrect net weight',
    expectedDecisionTooltip: 'The declared quantity/weight (<strong>17088.98</strong>) does not match document reference CHEDA.GB.2025.0000001.'
  },
  {
    ruleLevel: 3,
    ruleName: 'CommodityQuantityCheckDecisionRule',
    activeInternalDecisionCode: 'E31',
    expectedDecision: 'No match - Incorrect quantity',
    expectedDecisionTooltip: 'The declared quantity/weight (<strong>17088.98</strong>) does not match document reference CHEDA.GB.2025.0000001.'
  }
])('should show higher level results on Latest tab if the Active internal decision code is "$activeInternalDecisionCode"', async ({ ruleLevel, ruleName, activeInternalDecisionCode, expectedDecision, expectedDecisionTooltip }) => {
  const activeHigherLevelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: activeInternalDecisionCode,
            mode: 'Active',
            level: ruleLevel,
            ruleName
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  const declarationsWithHigherLevelNoMatch = {
    customsDeclarations: activeHigherLevelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: declarationsWithHigherLevelNoMatch })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  globalJsdom(payload)
  initFilters()

  const noMatchStatusField = document.body.querySelector('div#latest-view .btms-declaration tbody tr td strong.govuk-tag--red')
  expect(noMatchStatusField).toBeInTheDocument()
  expect(noMatchStatusField.innerHTML).toContain('No')

  const highlightedError = document.body.querySelector(`div#latest-view .btms-declaration tbody tr td div.btms-no-match`)
  expect(highlightedError).toBeInTheDocument()
  expect(queryByText(document.body, expectedDecision)).toBeInTheDocument()
  const hoverText = document.body.querySelector('.btms-details__tooltip--description')
  expect(hoverText).toBeInTheDocument()
  expect(hoverText.innerHTML).toBe(expectedDecisionTooltip)
})

test('should only show higher level result against the item document that has failed', async () => {
  const activeHigherLevelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              },
              {
                documentReference: 'CHEDP.GB.2025.0000002',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E20',
            mode: 'Active',
            level: 2,
            ruleName: 'CommodityCodeDecisionRule'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'C03',
            documentReference: 'CHEDP.GB.2025.0000002',
            internalDecisionCode: null,
            mode: 'Active'
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  const higherLevelNoMatchOnOneDocument = {
    customsDeclarations: activeHigherLevelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: higherLevelNoMatchOnOneDocument })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  globalJsdom(payload)
  initFilters()

  const noMatchStatusFields = document.body.querySelectorAll('div#latest-view .btms-declaration tbody tr td strong.govuk-tag--red')
  expect(noMatchStatusFields.length).toBe(1)
  expect(noMatchStatusFields[0].innerHTML).toContain('No')

  const highlightedErrors = document.body.querySelectorAll(`div#latest-view .btms-declaration tbody tr td div.btms-no-match`)
  expect(highlightedErrors.length).toBe(1)

  const noMatchDecisions = queryAllByText(document.body, 'No match - Incorrect commodity code')
  expect(noMatchDecisions.length).toBe(1)

  const hoverText = document.body.querySelector('.btms-details__tooltip--description')
  expect(hoverText).toBeInTheDocument()
  expect(hoverText.innerHTML).toBe('Commodity code <strong>0304719030</strong> cannot be found on document references CHEDA.GB.2025.0000001, CHEDP.GB.2025.0000002. Check that the commodity code is correct.')

  const matchStatusFields = document.body.querySelectorAll('div#latest-view .btms-declaration tbody tr td strong.govuk-tag--green')
  expect(matchStatusFields.length).toBe(1)
  expect(matchStatusFields[0].innerHTML).toContain('Yes')

  const matchDecisions = queryAllByText(document.body, 'Release - Inspection complete')
  expect(matchDecisions.length).toBe(1)
})

test('IUU with E76 decision should render highlighted display and decision text', async () => {
  const searchResults = {
    customsDeclarations: [
      {
        movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
        importPreNotificationIdentifiers: ['0000001'],
        iuuNotificationIdentifiers: ['IUU.GB.2026.0000001'],
        clearanceRequest: {
          declarationUcr: '1GB126344356000-ABC35932Y1BHX',
          commodities: [
            {
              itemNumber: 1,
              taricCommodityCode: '0304719030',
              goodsDescription: 'FROZEN MSC A COD FILLETS',
              netMass: '1',
              supplementaryUnits: 0,
              documents: [
                {
                  documentReference: 'CHEDP.GB.2026.0000001',
                  documentCode: 'N853'
                },
                {
                  documentReference: 'IUU.GB.2026.0000001',
                  documentCode: 'C673'
                }
              ],
              checks: [
                {
                  checkCode: 'H222',
                  departmentCode: 'PHA'
                },
                {
                  checkCode: 'H224',
                  departmentCode: 'PHA'
                }
              ]
            }
          ]
        },
        clearanceDecision: {
          results: [
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.0000001',
              documentReference: 'CHEDP.GB.2026.0000001',
              documentCode: 'N853',
              checkCode: 'H222',
              decisionCode: 'C03',
              decisionReason: null,
              internalDecisionCode: null
            },
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.0000001',
              documentReference: 'CHEDP.GB.2026.0000001',
              documentCode: 'N853',
              checkCode: 'H224',
              decisionCode: 'X00',
              decisionReason: null,
              internalDecisionCode: 'E76'
            },
          ]
        },
        finalisation: {
          finalState: '0',
          isManualRelease: false
        },
        updated: '2025-05-06T13:11:59.257Z'
      }
    ],
    importPreNotifications: [
      createImportPreNotification('CHEDP.GB.2026.0000001', 'CVEDP', 'CANCELLED', '2025-04-22T16:55:17.330Z', '1', '0304719030', 'FROZEN MSC A COD FILLETS', '1')
    ]
  }

  wreck.get
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: searchResults })
  .mockResolvedValueOnce({ payload: emptyResourceEvents })
  .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  globalJsdom(payload)
  initFilters()

  const declaration = getByRole(document.body, 'group', {
    name: '24GB0Z8WEJ9ZBTL73A'
  })

  expect(
    getByRole(declaration, 'row', {
      name: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.0000001 Yes POAO Release - CHED cancelled'
    })
  ).toBeInTheDocument()

  const iuuRow = getByRole(declaration, 'row', {
    name: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU.GB.2026.0000001 IUU reference IUU.GB.2026.0000001 cannot be found. Check that the reference is correct and update your customs declaration as required No IUU No match - No matching IUU notification'
  })
  expect(iuuRow).toBeInTheDocument()
  const redUnderlinesIuuReferenceCell = iuuRow.querySelector('td.btms-no-match')
  expect(redUnderlinesIuuReferenceCell).toBeInTheDocument()

  const iuuHoverover = declaration.querySelector('span[role=tooltip]')
  expect(iuuHoverover).toBeInTheDocument()
  expect(iuuHoverover.innerHTML).toContain('IUU reference IUU.GB.2026.0000001 cannot be found. Check that the reference is correct and update your customs declaration as required')
})

test('redirects to search page when IUU search is disabled', async () => {
  config.set('isIuuSearchEnabled', false)

  wreck.get
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: provider })

  const server = await initialiseServer()
  const credentials = await setupAuthedUserSession(server)

  const { statusCode, headers } = await server.inject({
    method: 'get',
    url: `${paths.SEARCH_RESULT}?${queryStringParams.SEARCH_TERM}=GBN-FIS-26-1A2B3C`,
    auth: {
      strategy: 'session',
      credentials
    }
  })

  expect(statusCode).toBe(302)
  expect(headers.location).toBe(paths.SEARCH)
})

test.each([
  {
    shouldShowReferenceAndStatus: false,
    chedType: "IPAFFS",
    iuuDocRef: "IUU.GBVARIOUS",
    decisionCode: 'H02',
    internalDecisionCode: null,
    iuuDecisionCode: 'H02',
    iuuInternalDecisionCode: null,
    expectedMainLineItemRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.1234567 Yes PHSI Hold - To be inspected',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU Hold - To be inspected'
  },
  {
    shouldShowReferenceAndStatus: false,
    chedType: "IPAFFS",
    iuuDocRef: "IUU.GBVARIOUS",
    decisionCode: 'X00',
    internalDecisionCode: 'E99',
    iuuDecisionCode: 'X00',
    iuuInternalDecisionCode: 'E99',
    expectedMainLineItemRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.1234567 No PHSI No match - Unknown error',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU No match - Unknown error'
  },
  {
    shouldShowReferenceAndStatus: true,
    chedType: "TRACES",
    iuuDocRef: "IUU.GB.2026.0000001",
    decisionCode: 'H02',
    internalDecisionCode: null,
    iuuDecisionCode: 'X00',
    iuuInternalDecisionCode: 'E99',
    expectedMainLineItemRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.1234567 Yes PHSI Hold - To be inspected',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU.GB.2026.0000001 No IUU No match - Unknown error'
  },
  {
    shouldShowReferenceAndStatus: true,
    chedType: "TRACES",
    iuuDocRef: "IUU.GB.2026.0000001",
    decisionCode: 'H02',
    internalDecisionCode: null,
    iuuDecisionCode: 'X00',
    iuuInternalDecisionCode: 'E76',
    expectedMainLineItemRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.1234567 Yes PHSI Hold - To be inspected',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU.GB.2026.0000001 IUU reference IUU.GB.2026.0000001 cannot be found. Check that the reference is correct and update your customs declaration as required No IUU No match - No matching IUU notification'
  },
  {
    shouldShowReferenceAndStatus: true,
    chedType: "TRACES",
    iuuDocRef: "IUU.GB.2026.0000001",
    decisionCode: 'H02',
    internalDecisionCode: null,
    iuuDecisionCode: 'H02',
    iuuInternalDecisionCode: null,
    expectedMainLineItemRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 CHEDP.GB.2026.1234567 Yes PHSI Hold - To be inspected',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU.GB.2026.0000001 Yes IUU Hold - To be inspected'
  }
])('when declaration is associated to $chedType CHED, then CHED reference and Match status display should be $shouldShowReferenceAndStatus', async ({
  shouldShowReferenceAndStatus,
  chedType,
  iuuDocRef,
  decisionCode,
  internalDecisionCode,
  iuuDecisionCode,
  iuuInternalDecisionCode,
  expectedMainLineItemRow,
  expectedIuuRow
}) => {
  config.set('isTracesChedsEnabled', true)

  const searchResults = {
    customsDeclarations: [
      {
        movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
        clearanceRequest: {
          declarationUcr: '5GB123456789000-BDOV123456',
          commodities: [
            {
              itemNumber: 1,
              taricCommodityCode: '0304719030',
              goodsDescription: 'FROZEN MSC A COD FILLETS',
              netMass: '1',
              documents: [
                {
                  documentCode: '9115',
                  documentReference: 'CHEDP.GB.2026.1234567'
                },
                {
                  documentCode: 'C673',
                  documentReference: iuuDocRef
                }
              ],
              checks: [
                {
                  checkCode: 'H219'
                },
                {
                  checkCode: 'H224'
                }
              ]
            }
          ]
        },
        clearanceDecision: {
          results: [
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.1234567',
              documentReference: 'CHEDP.GB.2026.1234567',
              documentCode: '9115',
              checkCode: 'H219',
              decisionCode,
              decisionReason: null,
              internalDecisionCode
            },
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.1234567',
              documentReference: 'CHEDP.GB.2026.1234567',
              documentCode: 'C673',
              checkCode: 'H224',
              decisionCode: iuuDecisionCode,
              decisionReason: null,
              internalDecisionCode: iuuInternalDecisionCode
            }
          ]
        },
        finalisation: {
          isManualRelease: false,
          finalState: '0'
        },
        updated: '2025-05-12T11:13:17.330Z'
      }
    ]
  }

  if (chedType === "IPAFFS") {
    searchResults.importPreNotifications = [
      createImportPreNotification('CHEDP.GB.2026.1234567', 'CVEDP', 'IN_PROGRESS', '2025-04-22T16:55:17.330Z', '1', '0304719030', 'FROZEN MSC A COD FILLETS', '1')
    ]
    searchResults.cheds = []
  } else {
    searchResults.importPreNotifications = []
    searchResults.cheds = [
      {
        ched: {
          exchangedDocument: {
            identifier: 'CHEDP.GB.2026.1234567'
          }
        }
      }
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: searchResults })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  globalJsdom(payload)

  const declaration = getByRole(document.body, 'group', {
    name: '24GB0Z8WEJ9ZBTL73A'
  })

  expect(
    getByRole(declaration, 'row', {
      name: expectedMainLineItemRow
    })
  ).toBeInTheDocument()

  expect(
    getByRole(declaration, 'row', {
      name: expectedIuuRow
    })
  ).toBeInTheDocument()
})

test.each([
  {
    iuuInternalDecisionCode: 'E99',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU Reference Not Supplied No IUU No match - Unknown error'
  },
  {
    iuuInternalDecisionCode: 'E76',
    expectedIuuRow: '1 0304719030 FROZEN MSC A COD FILLETS 1 IUU Reference Not Supplied IUU reference was not supplied. Check that the reference is correct and update your customs declaration as required No IUU No match - No matching IUU notification'
  }
])('TRACES CHED IUU with decision code $iuuInternalDecisionCode with missing reference should render relevant IUU row', async ({ iuuInternalDecisionCode, expectedIuuRow }) => {
  config.set('isTracesChedsEnabled', true)

  const searchResults = {
    customsDeclarations: [
      {
        movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
        importPreNotificationIdentifiers: ['0000001'],
        iuuNotificationIdentifiers: ['IUU.GB.2026.0000001'],
        clearanceRequest: {
          declarationUcr: '1GB126344356000-ABC35932Y1BHX',
          commodities: [
            {
              itemNumber: 1,
              taricCommodityCode: '0304719030',
              goodsDescription: 'FROZEN MSC A COD FILLETS',
              netMass: '1',
              supplementaryUnits: 0,
              documents: [
                {
                  documentReference: 'CHEDP.GB.2026.0000001',
                  documentCode: 'N853'
                }
              ],
              checks: [
                {
                  checkCode: 'H222',
                  departmentCode: 'PHA'
                },
                {
                  checkCode: 'H224',
                  departmentCode: 'PHA'
                }
              ]
            }
          ]
        },
        clearanceDecision: {
          results: [
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.0000001',
              documentReference: 'CHEDP.GB.2026.0000001',
              documentCode: 'N853',
              checkCode: 'H222',
              decisionCode: 'C03',
              decisionReason: null,
              internalDecisionCode: null
            },
            {
              itemNumber: 1,
              importPreNotification: 'CHEDP.GB.2026.0000001',
              documentReference: 'CHEDP.GB.2026.0000001',
              documentCode: 'N853',
              checkCode: 'H224',
              decisionCode: 'X00',
              decisionReason: null,
              internalDecisionCode: iuuInternalDecisionCode
            },
          ]
        },
        finalisation: {
          finalState: '0',
          isManualRelease: false
        },
        updated: '2025-05-06T13:11:59.257Z'
      }
    ],
    importPreNotifications: [],
    cheds: [
      {
        ched: {
          exchangedDocument: {
            identifier: 'CHEDP.GB.2026.0000001'
          }
        }
      }
    ]
  }

  wreck.get
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: searchResults })
  .mockResolvedValueOnce({ payload: emptyResourceEvents })
  .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  globalJsdom(payload)
  initFilters()

  const declaration = getByRole(document.body, 'group', {
    name: '24GB0Z8WEJ9ZBTL73A'
  })

  const iuuRow = getByRole(declaration, 'row', {
    name: expectedIuuRow
  })
  expect(iuuRow).toBeInTheDocument()
})

test('show FIS Notifications when feature flag enabled', async () => {
  config.set('isFisNotificationsEnabled', true)

  const iuuSearchResults = {
    customsDeclarations: [],
    importPreNotifications: [],
    cheds: [],
    iuus: [
      {
        iuuNotification: {
          reference: "IUU.GB.2026.0000001",
          iuuOption: "IUUOK",
          lastUpdated: "2026-10-27T09:01:00.000Z"
        }
      },
      {
        iuuNotification: {
          reference: "IUU.GB.2026.0000002",
          iuuOption: "IUUNotCompliant",
          lastUpdated: "2026-10-27T09:02:00.000Z"
        }
      }
    ]
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: iuuSearchResults })

  const { payload, headers } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  expect(
    getByRole(document.body, 'heading', { name: 'Fish Imports Service (FIS) notification details', level: 3 })
  ).toBeInTheDocument()

  const fisNotificationValues = document.body.querySelectorAll('.fis-details__summary .btms-fis-notification-summary .govuk-summary-list__row')
  expect(fisNotificationValues.length).toBe(6)

  expect(fisNotificationValues[0].querySelector('.govuk-summary-list__value').innerHTML).toContain('IUU.GB.2026.0000002')
  expect(fisNotificationValues[1].querySelector('.govuk-summary-list__value span.govuk-tag--red').innerHTML).toContain('Rejected')
  expect(fisNotificationValues[2].querySelector('.govuk-summary-list__value').innerHTML).toContain('27 October 2026, 09:02')

  expect(fisNotificationValues[3].querySelector('.govuk-summary-list__value').innerHTML).toContain('IUU.GB.2026.0000001')
  expect(fisNotificationValues[4].querySelector('.govuk-summary-list__value span.govuk-tag--green').innerHTML).toContain('Valid')
  expect(fisNotificationValues[5].querySelector('.govuk-summary-list__value').innerHTML).toContain('27 October 2026, 09:01')
})

test('show no matching FIS Notifications message when IUU search results are empty', async () => {
  config.set('isFisNotificationsEnabled', true)

  const iuuSearchResults = {
    ...relatedImportDeclarations,
    cheds: [],
    iuus: []
  }

  wreck.get
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: iuuSearchResults })
  .mockResolvedValueOnce({ payload: emptyResourceEvents }) //IPAFFS CHED resource events
  .mockResolvedValueOnce({ payload: emptyResourceEvents }) //TRACES CHED resource events
  .mockResolvedValueOnce({ payload: emptyResourceEvents }) // Customs Declaration resource events

  const { payload, headers } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  expect(
    getByRole(document.body, 'heading', { name: 'Fish Imports Service (FIS) notification details', level: 3 })
  ).toBeInTheDocument()

  const noMatchesMessage = getByText(document.body, 'There are no matching Fish Imports Service (FIS) notification details')
  expect(noMatchesMessage).toBeInTheDocument()
  expect(noMatchesMessage).toHaveClass('govuk-inset-text')
})

test.each([
  {
    iuuOption: 'IUUOK',
    expectedStatus: 'Valid',
    expectedClass: 'govuk-tag--green'
  },
  {
    iuuOption: 'IUUNA',
    expectedStatus: 'Valid',
    expectedClass: 'govuk-tag--green'
  },
  {
    iuuOption: 'IUUNotCompliant',
    expectedStatus: 'Rejected',
    expectedClass: 'govuk-tag--red'
  },
  {
    iuuOption: null,
    expectedStatus: 'In Progress',
    expectedClass: 'govuk-tag--yellow'
  }
])('status should be "$expectedStatus" with label class "$expectedClass" when iuuOption is "$iuuOption".', async ({ iuuOption, expectedStatus, expectedClass }) => {
  config.set('isFisNotificationsEnabled', true)

  const iuuSearchResults = {
    customsDeclarations: [],
    importPreNotifications: [],
    cheds: [],
    iuus: [
      {
        iuuNotification: {
          reference: "IUU.GB.2026.0000001",
          iuuOption,
          lastUpdated: "2026-10-27T09:00:00.000Z"
        }
      }
    ]
  }

  wreck.get
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: provider })
  .mockResolvedValueOnce({ payload: iuuSearchResults })

  const { payload, headers } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73A'))

  expect(headers['cache-control']).toBe('no-store')

  globalJsdom(payload)
  initFilters()

  const statusField = document.body.querySelector('.fis-details__summary .btms-fis-notification-summary .govuk-summary-list__row .govuk-summary-list__value span')
  expect(statusField.innerHTML).toContain(expectedStatus)
  expect(statusField).toHaveClass(expectedClass)
})

const fisNotification = {
  reference: 'IUU.GB.2026.0014581',
  iuuOption: 'IUUOK',
  lastUpdated: '2026-10-26T19:17:47.000Z'
}

const fisTimelineSearchResults = () => {
  const declaration = createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '5GB123456789000-BDOV123456', '2025-01-01T09:00:00.000Z')
  declaration.clearanceRequest.commodities[0].documents.push({
    documentCode: 'C673',
    documentReference: fisNotification.reference
  })

  return {
    customsDeclarations: [declaration],
    importPreNotifications: [],
    iuus: [{ iuuNotification: fisNotification }]
  }
}

const iuuResourceEvents = [{
  resourceType: 'IuuNotification',
  message: JSON.stringify({
    resource: {
      id: fisNotification.reference,
      iuuNotification: fisNotification
    }
  })
}]

test('shows FIS notification events on the timeline when the feature flag is enabled', async () => {
  config.set('isFisNotificationsEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: fisTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: iuuResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(getAllByText(document.body, 'FIS to BTMS')).toHaveLength(1)

  const timeline = document.querySelector('.btms-search-result-timeline')
  expect(within(timeline).getByText('IUU.GB.2026.0014581')).toBeInTheDocument()
  expect(within(timeline).getByText('Valid')).toBeInTheDocument()
  expect(within(timeline).getByText('Created')).toBeInTheDocument()
  expect(timeline.querySelector('time[datetime="2026-10-26T19:17:47.000Z"]')).not.toBeNull()
})

test('does not show FIS notification events on the timeline when the feature flag is disabled', async () => {
  config.set('isFisNotificationsEnabled', false)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: fisTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(wreck.get).toHaveBeenCalledTimes(4)
  expect(queryAllByText(document.body, 'FIS to BTMS')).toHaveLength(0)
})

const gmrResourceEvents = (gmr) => [{
  resourceType: 'Gmr',
  message: JSON.stringify({ resource: gmr })
}]

const gmr = {
  id: 'GMRZ1A2B3C4D5',
  state: 'EMBARKED',
  plannedCrossing: { routeId: 'GBRFDPORT', departsAt: '2026-12-07T20:00:00' },
  checkedInCrossing: { routeId: 'GBRFDPORT', arrivesAt: '2026-12-09T14:30:00' },
  actualCrossing: { routeId: 'GBRFDPORT', arrivesAt: '2026-12-09T15:00:00' },
  updatedSource: '2026-12-07T21:05:00.000Z'
}

const gmrTimelineSearchResults = () => ({
  customsDeclarations: [createCustomsDeclaration('24GB0Z8WEJ9ZBTL73B', '5GB123456789000-BDOV123456', '2025-01-01T09:00:00.000Z')],
  importPreNotifications: [],
  iuus: []
})

test('shows GMR events on the timeline with every crossing that is set', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: gmrTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: gmrResourceEvents(gmr) })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(getAllByText(document.body, 'GVMS to BTMS')).toHaveLength(1)

  const timeline = document.querySelector('.btms-search-result-timeline')
  expect(within(timeline).getByText('GMRZ1A2B3C4D5')).toBeInTheDocument()
  expect(within(timeline).getByText('Planned departure')).toBeInTheDocument()
  expect(within(timeline).getByText('Checked In')).toBeInTheDocument()
  expect(within(timeline).getByText('Actual arrival time')).toBeInTheDocument()
  expect(within(timeline).getByText('Status')).toBeInTheDocument()
  expect(within(timeline).getByText('EMBARKED')).toBeInTheDocument()
  expect(timeline.querySelector('time[datetime="2026-12-07T20:00:00"]')).not.toBeNull()
  expect(timeline.querySelector('time[datetime="2026-12-09T14:30:00"]')).not.toBeNull()
  expect(timeline.querySelector('time[datetime="2026-12-09T15:00:00"]')).not.toBeNull()
})

test('shows only the crossings a GMR has', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: gmrTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: gmrResourceEvents({ id: 'GMRZ1A2B3C4D5', state: 'OPEN', plannedCrossing: gmr.plannedCrossing, updatedSource: gmr.updatedSource }) })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  const timeline = document.querySelector('.btms-search-result-timeline')
  expect(within(timeline).getByText('Planned departure')).toBeInTheDocument()
  expect(within(timeline).queryByText('Checked In')).toBeNull()
  expect(within(timeline).queryByText('Actual arrival time')).toBeNull()
  expect(within(timeline).getByText('OPEN')).toBeInTheDocument()
})

test('orders GMR events among the other timeline events by updatedSource', async () => {
  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: gmrTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: [
      clearanceRequestResourceEvent('2026-12-07T21:06:00.000Z'),
      ...gmrResourceEvents(gmr),
      clearanceRequestResourceEvent('2026-12-07T20:30:00.000Z')
    ] })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  const labels = timelineLabels()

  expect(labels).toHaveLength(3)
  expect(labels[0]).toContain('CDS clearance request')
  expect(labels[1]).toContain('GMRZ1A2B3C4D5')
  expect(labels[2]).toContain('CDS clearance request')
})

test('shows a GMR once on the MRN timeline when it is also linked to a TRACES CHED', async () => {
  config.set('isTracesChedsEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: { ...gmrTimelineSearchResults(), cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')] } })
    .mockResolvedValueOnce({ payload: gmrResourceEvents(gmr) })
    .mockResolvedValueOnce({ payload: gmrResourceEvents(gmr) })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(getAllByText(document.body, 'GVMS to BTMS')).toHaveLength(1)
  expect(timelineLabels().filter(label => label.includes('GMRZ1A2B3C4D5'))).toHaveLength(1)
})

test('keeps separate GMR updates when a TRACES CHED shares the GMR', async () => {
  config.set('isTracesChedsEnabled', true)

  const openedGmr = { id: gmr.id, state: 'OPEN', plannedCrossing: gmr.plannedCrossing, updatedSource: '2026-12-07T20:00:00.000Z' }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: { ...gmrTimelineSearchResults(), cheds: [createTracesChed('CHEDA.GB.2025.0000001', '2025-06-01T09:30:00.000Z')] } })
    .mockResolvedValueOnce({ payload: gmrResourceEvents(gmr) })
    .mockResolvedValueOnce({ payload: [...gmrResourceEvents(openedGmr), ...gmrResourceEvents(gmr)] })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(getAllByText(document.body, 'GVMS to BTMS')).toHaveLength(2)
  expect(getAllByText(document.body, 'OPEN')).toHaveLength(1)
  expect(getAllByText(document.body, 'EMBARKED')).toHaveLength(1)
})

const clearanceRequestResourceEvent = (messageSentAt) => ({
  resourceType: 'CustomsDeclaration',
  subResourceType: 'ClearanceRequest',
  message: JSON.stringify({
    resource: {
      clearanceRequest: {
        externalVersion: 1,
        messageSentAt,
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            documents: [],
            checks: []
          }
        ]
      }
    }
  })
})

const timelineLabels = () =>
  Array.from(document.querySelectorAll('.btms-search-result-timeline .moj-timeline__item .moj-timeline__title'))
    .map(el => el.textContent.replace(/\s+/g, ' ').trim())

test('orders FIS notification events among the other timeline events by lastUpdated', async () => {
  config.set('isFisNotificationsEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: fisTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: [clearanceRequestResourceEvent('2026-10-26T20:00:00.000Z')] })
    .mockResolvedValueOnce({ payload: iuuResourceEvents })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  const labels = timelineLabels()

  expect(labels[0]).toContain('CDS clearance request')
  expect(labels[1]).toContain('IUU.GB.2026.0014581')
  expect(labels[1]).toContain('FIS to BTMS')
})

test('keeps the other timeline events when a FIS notification fetch fails', async () => {
  config.set('isFisNotificationsEnabled', true)

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: fisTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: [clearanceRequestResourceEvent('2026-10-26T20:00:00.000Z')] })
    .mockRejectedValueOnce(new Error('boom'))

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  const labels = timelineLabels()

  expect(labels.some((label) => label.includes('CDS clearance request'))).toBe(true)
  expect(labels.some((label) => label.includes('FIS to BTMS'))).toBe(false)
})

test('escapes markup in FIS notification references', async () => {
  config.set('isFisNotificationsEnabled', true)

  const hostileEvent = {
    ...iuuResourceEvents[0],
    message: JSON.stringify({
      resource: {
        iuuNotification: {
          reference: '<b>x</b>',
          lastUpdated: '2026-10-26T19:17:47.122Z',
          iuuOption: 'IUUOK'
        }
      }
    })
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: fisTimelineSearchResults() })
    .mockResolvedValueOnce({ payload: [] })
    .mockResolvedValueOnce({ payload: [hostileEvent] })

  const { payload } = await injectSearchResult(searchResultUrl('24GB0Z8WEJ9ZBTL73B'))

  globalJsdom(payload)

  expect(document.querySelector('.moj-timeline__title b')).toBeNull()
  expect(timelineLabels().some((label) => label.includes('<b>x</b>'))).toBe(true)
})

test('should only show passive no match result against the item document that has failed', async () => {
  const activeHigherLevelNoMatchDeclarations = [
    {
      movementReferenceNumber: '24GB0Z8WEJ9ZBTL73A',
      clearanceRequest: {
        declarationUcr: '1GB126344356000-ABC35932Y1BHX',
        commodities: [
          {
            itemNumber: 1,
            taricCommodityCode: '0304719030',
            goodsDescription: 'FROZEN MSC A COD FILLETS',
            netMass: '17088.98',
            supplementaryUnits: 0,
            documents: [
              {
                documentReference: 'CHEDA.GB.2025.0000001',
                documentCode: 'N002'
              },
              {
                documentReference: 'CHEDP.GB.2025.0000002',
                documentCode: 'N002'
              }
            ],
            checks: [{ checkCode: 'H218', departmentCode: 'HMI' }]
          }
        ]
      },
      clearanceDecision: {
        results: [
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'C03',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: null,
            mode: 'Active',
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'X00',
            documentReference: 'CHEDA.GB.2025.0000001',
            internalDecisionCode: 'E20',
            mode: 'Passive',
            level: 2,
            ruleName: 'CommodityCodeDecisionRule'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'C03',
            documentReference: 'CHEDP.GB.2025.0000002',
            internalDecisionCode: null,
            mode: 'Active'
          },
          {
            itemNumber: 1,
            checkCode: 'H218',
            decisionCode: 'C03',
            documentReference: 'CHEDA.GB.2025.0000002',
            internalDecisionCode: null,
            mode: 'Passive',
            level: 2,
            ruleName: 'CommodityCodeDecisionRule'
          }
        ]
      },
      finalisation: {
        finalState: '0',
        isManualRelease: false
      },
      updated: '2025-05-06T13:11:59.257Z'
    }
  ]

  const higherLevelNoMatchOnOneDocument = {
    customsDeclarations: activeHigherLevelNoMatchDeclarations,
    importPreNotifications
  }

  wreck.get
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: provider })
    .mockResolvedValueOnce({ payload: higherLevelNoMatchOnOneDocument })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })
    .mockResolvedValueOnce({ payload: emptyResourceEvents })

  const server = await initialiseServer()
  const credentials = await setupAuthedAdminUserSession(server)

  const { payload } = await server.inject({
    method: 'get',
    url: searchResultLevelsViewUrl('24GB0Z8WEJ9ZBTL73A'),
    auth: {
      strategy: 'session',
      credentials
    }
  })

  globalJsdom(payload)
  initFilters()

  const noMatchStatusFields = document.body.querySelectorAll('div#levels-view .btms-declaration-levels-result tbody tr td strong.govuk-tag--red')
  expect(noMatchStatusFields.length).toBe(1)
  expect(noMatchStatusFields[0].innerHTML).toContain('No')

  const highlightedErrors = document.body.querySelectorAll(`div#levels-view .btms-declaration-levels-result tbody tr td div.btms-no-match`)
  expect(highlightedErrors.length).toBe(1)

  const noMatchDecisions = queryAllByText(document.body, 'No match - Incorrect commodity code')
  expect(noMatchDecisions.length).toBe(1)

  const hoverText = document.body.querySelector('.btms-details__tooltip--description')
  expect(hoverText).toBeInTheDocument()
  expect(hoverText.innerHTML).toBe('Commodity code <strong>0304719030</strong> cannot be found on document references CHEDA.GB.2025.0000001, CHEDP.GB.2025.0000002. Check that the commodity code is correct.')

  const matchStatusFields = document.body.querySelectorAll('div#levels-view .btms-declaration-levels-result tbody tr td strong.govuk-tag--green')
  expect(matchStatusFields.length).toBe(1)
  expect(matchStatusFields[0].innerHTML).toContain('Yes')

  const matchDecisions = queryAllByText(document.body, 'Release - Inspection complete')
  expect(matchDecisions.length).toBe(2)
})

describe('No matches tab', () => {
  const mrn = '24GB0Z8WEJ9ZBTL73B'

  const getTabs = async (scope, results) => {
    const declaration = createCustomsDeclaration(mrn, '1GB126344356000-ABC35932Y1BHX', '2025-05-06T13:11:59.257Z')
    declaration.clearanceDecision.results = results

    wreck.get
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({ payload: provider })
      .mockResolvedValueOnce({ payload: { customsDeclarations: [declaration], importPreNotifications: [] } })
      .mockResolvedValueOnce({ payload: emptyResourceEvents })

    const server = await initialiseServer()
    const { payload, statusCode } = await server.inject({
      method: 'get',
      url: searchResultUrl(mrn),
      auth: { strategy: 'session', credentials: { ...createAuthedUser(undefined, 'entraId'), scope } },
      headers: COOKIE_POLICY_HEADER
    })

    expect(statusCode).toBe(200)
    globalJsdom(payload)

    return Array.from(document.querySelectorAll('.govuk-tabs__tab')).map(tab => tab.textContent.trim())
  }

  const matched = { itemNumber: 1, checkCode: 'H218', decisionCode: 'C03', documentReference: 'CHEDA.GB.2025.0000001', internalDecisionCode: null, mode: 'Active' }
  const levelOneNoMatch = { itemNumber: 3, checkCode: 'H220', decisionCode: 'X00', documentReference: 'CHEDP.BB.2025.NOMATCH', internalDecisionCode: 'E70', mode: 'Active' }
  const levelTwoNoMatch = { itemNumber: 2, checkCode: 'H222', decisionCode: 'X00', documentReference: 'CHEDP.GB.2025.0000002', internalDecisionCode: 'E20', mode: 'Passive' }
  const levelThreeNoMatch = { ...levelTwoNoMatch, internalDecisionCode: 'E30' }

  test('shows an empty tab after Timeline to an admin when an item does not match', async () => {
    expect(await getTabs(['admin'], [matched, levelOneNoMatch])).toEqual(['Latest', 'Timeline', 'No matches (1)'])
    expect(document.querySelector('#no-matches-view').innerHTML.trim()).toBe('')
  })

  test('counts each item once across levels 1, 2 and 3', async () => {
    expect(await getTabs(['admin'], [matched, levelOneNoMatch, levelTwoNoMatch, levelThreeNoMatch]))
      .toEqual(['Latest', 'Timeline', 'No matches (2)', 'L2/L3 Result'])
  })

  test('is not shown to an admin when every item matches', async () => {
    expect(await getTabs(['admin'], [matched])).toEqual(['Latest', 'Timeline'])
    expect(document.querySelector('#no-matches-view')).toBeNull()
  })

  test.each([[['private_beta']], [[]], [null]])('is not shown when user scopes are %j', async (scope) => {
    expect(await getTabs(scope, [matched, levelOneNoMatch])).toEqual(['Latest', 'Timeline'])
    expect(document.querySelector('#no-matches-view')).toBeNull()
  })
})
