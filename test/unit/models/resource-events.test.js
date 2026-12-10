import { mapResourceEvents, RESOURCE_TYPE } from '../../../src/models/resource-events.js'

test('maps Clearance Request Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'CustomsDeclaration',
    subResourceType: 'ClearanceRequest',
    message: '{\n'
      + '    "resource": {\n'
      + '      "clearanceRequest": {\n'
      + '        "externalVersion": 1,\n'
      + '        "messageSentAt": "2025-01-01T09:00:00.000Z",\n'
      + '        "commodities": [\n'
      + '          {\n'
      + '            "itemNumber": 1,\n'
      + '            "goodsDescription": "Horse Re-entry",\n'
      + '            "taricCommodityCode": "1601009105",\n'
      + '            "documents": [\n'
      + '              {\n'
      + '                "documentCode": "C640",\n'
      + '                "documentReference": "CHEDA.GB.2025.0000001"\n'
      + '              }\n'
      + '            ],\n'
      + '            "checks": [{\n'
      + '              "checkCode": "H221"\n'
      + '            }]\n'
      + '          }\n'
      + '        ]\n'
      + '      }\n'
      + '    }\n'
      + '  }',
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "commodities": [
      {
        "checks": [
          {
            "authority": "APHA",
            "checkCode": "H221",
            "chedReference": "CHEDA.GB.2025.0000001"
          }
        ],
        "commodityCode": "1601009105",
        "description": "Horse Re-entry",
        "itemNumber": 1
      }
    ],
    "created": "2025-01-01T09:00:00.000Z",
    "eventTitle": "CDS clearance request",
    "eventType": "CdsDecisionRequest",
    "source": "CDS to BTMS",
    "externalVersion": 1
  })
})

test('maps Decision Notification Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'CustomsDeclaration',
    subResourceType: 'ClearanceDecision',
    message: '{\n'
      + '    "resource": {\n'
      + '      "clearanceRequest": {\n'
      + '        "commodities": [\n'
      + '          {\n'
      + '            "itemNumber": 1,\n'
      + '            "goodsDescription": "Horse Re-entry",\n'
      + '            "taricCommodityCode": "1601009105"\n'
      + '          }\n'
      + '        ]\n'
      + '      },\n'
      + '      "clearanceDecision": {\n'
      + '        "externalVersionNumber": 1,\n'
      + '        "decisionNumber": 1,\n'
      + '        "items": [\n'
      + '          {\n'
      + '            "itemNumber": 1\n'
      + '          }\n'
      + '        ],\n'
      + '        "results": [\n'
      + '          {\n'
      + '            "itemNumber": 1,\n'
      + '            "documentReference": "CHEDA.GB.2025.0000001",\n'
      + '            "checkCode": "H221",\n'
      + '            "documentCode": "N002",\n'
      + '            "decisionCode": "X00",\n'
      + '            "internalDecisionCode": "E70"\n'
      + '          }\n'
      + '        ],\n'
      + '        "created": "2025-01-01T09:00:00.000Z"\n'
      + '      },\n'
      + '      "finalisation": {\n'
      + '        "isManualRelease": true\n'
      + '      }\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "commodities": [
      {
        "commodityCode": "1601009105",
        "decisions": [
          {
            "authority": "APHA",
            "checkCode": "H221",
            "documentCode": "N002",
            "chedReference": "CHEDA.GB.2025.0000001",
            "decision": "No match - CHED cannot be found",
            "decisionCode": "X00"
          }
        ],
        "description": "Horse Re-entry",
        "itemNumber": 1
      }
    ],
    "created": "2025-01-01T09:00:00.000Z",
    "eventTitle": "BTMS decision",
    "eventType": "BtmsDecision",
    "source": "BTMS to CDS",
    "status": "Finalised - Manually released",
    "decisionNumber": 1,
    "externalVersionNumber": 1
  })
})

test('maps Decision Notification Resource Event with unknown internal decision code', () => {
  const resourceEvents = [{
    resourceType: 'CustomsDeclaration',
    subResourceType: 'ClearanceDecision',
    message: '{\n'
      + '    "resource": {\n'
      + '      "clearanceRequest": {\n'
      + '        "commodities": [\n'
      + '          {\n'
      + '            "itemNumber": 1,\n'
      + '            "goodsDescription": "Horse Re-entry",\n'
      + '            "taricCommodityCode": "1601009105"\n'
      + '          }\n'
      + '        ]\n'
      + '      },\n'
      + '      "clearanceDecision": {\n'
      + '        "externalVersionNumber": 1,\n'
      + '        "decisionNumber": 2,\n'
      + '        "items": [\n'
      + '          {\n'
      + '            "itemNumber": 1\n'
      + '          }\n'
      + '        ],\n'
      + '        "results": [\n'
      + '          {\n'
      + '            "itemNumber": 1,\n'
      + '            "documentReference": "CHEDA.GB.2025.0000001",\n'
      + '            "checkCode": "H221",\n'
      + '            "documentCode": "N002",\n'
      + '            "decisionCode": "X00",\n'
      + '            "internalDecisionCode": "E1000"\n'
      + '          }\n'
      + '        ],\n'
      + '        "created": "2025-01-01T09:00:00.000Z"\n'
      + '      },\n'
      + '      "finalisation": {\n'
      + '        "isManualRelease": true\n'
      + '      }\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "commodities": [
      {
        "commodityCode": "1601009105",
        "decisions": [
          {
            "authority": "APHA",
            "checkCode": "H221",
            "documentCode": "N002",
            "chedReference": "CHEDA.GB.2025.0000001",
            "decision": "No match",
            "decisionCode": "X00"
          }
        ],
        "description": "Horse Re-entry",
        "itemNumber": 1
      }
    ],
    "created": "2025-01-01T09:00:00.000Z",
    "eventTitle": "BTMS decision",
    "eventType": "BtmsDecision",
    "source": "BTMS to CDS",
    "status": "Finalised - Manually released",
    "decisionNumber": 2,
    "externalVersionNumber": 1
  })
})

test('maps Finalisation Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'CustomsDeclaration',
    subResourceType: 'Finalisation',
    message: '{\n'
      + '    "resource": {\n'
      + '      "finalisation": {\n'
      + '        "isManualRelease": true,\n'
      + '        "externalVersion": 1,\n'
      + '        "messageSentAt": "2025-01-01T09:00:00.000Z"\n'
      + '      }\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "created": "2025-01-01T09:00:00.000Z",
    "eventTitle": "CDS finalisation",
    "eventType": "CdsFinalisation",
    "source": "CDS to BTMS",
    "status": "Finalised - Manually released",
    "version": 1
  })
})

test('maps CDS Error Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'CustomsDeclaration',
    subResourceType: 'ExternalError',
    message: '{\n'
      + '    "resource": {\n'
      + '      "externalErrors": [\n'
      + '        {\n'
      + '          "messageSentAt": "2025-01-01T09:00:00.000Z",\n'
      + '          "errors": [\n'
      + '            {\n'
      + '              "code": "HMRCVAL101",\n'
      + '              "message": "An error notification sent by CDS into BTMS"\n'
      + '            }\n'
      + '          ]\n'
      + '        }\n'
      + '      ]\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "created": "2025-01-01T09:00:00.000Z",
    "errors": [
      {
        "created": "2025-01-01T09:00:00.000Z",
        "errorCode": "HMRCVAL101",
        "errorMessage": "An error notification sent by CDS into BTMS"
      }
    ],
    "eventTitle": "CDS processing error",
    "eventType": "CdsError",
    "source": "CDS to BTMS"
  })
})

test('maps Processing Error Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'ProcessingError',
    message: '{\n'
      + '    "resource": {\n'
      + '      "processingErrors": [\n'
      + '        {\n'
      + '          "errors": [\n'
      + '            {\n'
      + '              "code": "ALVSVAL303",\n'
      + '              "message": "An error detected in the Imports Processor"\n'
      + '            }\n'
      + '          ],\n'
      + '          "externalVersion": 1,\n'
      + '          "created": "2025-01-01T09:00:00.000Z"\n'
      + '        }\n'
      + '      ]\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "created": "2025-01-01T09:00:00.000Z",
    "errors": [
      {
        "created": "2025-01-01T09:00:00.000Z",
        "errorCode": "ALVSVAL303",
        "errorMessage": "An error detected in the Imports Processor"
      }
    ],
    "eventTitle": "BTMS processing error",
    "eventType": "BtmsError",
    "source": "BTMS to CDS"
  })
})

test('maps Import Pre Notification Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'ImportPreNotification',
    message: '{\n'
      + '    "resource": {\n'
      + '      "importPreNotification": {\n'
      + '        "referenceNumber": "CHEDA.GB.2025.0000001",\n'
      + '        "status": "VALIDATED",\n'
      + '        "decisionDate": "2025-01-01T09:00:00.000Z",\n'
      + '        "updatedSource": "2025-01-01T09:00:00.000Z",\n'
      + '        "partTwo": {\n'
      + '          "decision": {\n'
      + '            "decision": "Horse Re-entry"\n'
      + '          }\n'
      + '        }\n'
      + '      }\n'
      + '    }\n'
      + '  }'
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "created": "2025-01-01T09:00:00.000Z",
    "decision": "Horse Re-entry",
    "eventTitle": "CHEDA.GB.2025.0000001",
    "eventType": "Ched",
    "source": "IPAFFS to BTMS",
    "status": "VALIDATED"
  })
})

test.each([
  {
    resourceType: 'ImportPreNotification',
    message: null
  },
  {
    resourceType: 'ImportPreNotification'
  }
])('skips resource event if message not present', (resourceEvent) => {
  const resourceEvents = [resourceEvent]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result.length).toBe(0)
})

test('skips resource event if unable to parse and map', () => {
  const resourceEvents = [
    {
      resourceType: 'ImportPreNotification',
      message: '{\n'
        + '    "resource": {\n'
        + '      "importPreNotification": {\n'
        + '        "referenceNumber": "CHEDA.GB.2025.0000001",\n'
        + '        "status": "VALIDATED",\n'
        + '        "decisionDate": "2025-01-01T09:00:00.000Z",\n'
        + '        "updatedSource": "2025-01-01T09:00:00.000Z",\n'
        + '        "partTwo": {\n'
        + '          "decision": {\n'
        + '            "decision": "Horse Re-entry"\n'
        + '          }\n'
        + '        }\n'
        + '      }\n'
        + '    }\n'
        + '  }'
    },
    {
      resourceType: 'ImportPreNotification',
      message: 'invalid json'
    }
  ]

  const result = mapResourceEvents(undefined, "CHEDA.GB.2025.0000001", resourceEvents)

  expect(result.length).toBe(1)
  expect(result[0]).toEqual({
    "created": "2025-01-01T09:00:00.000Z",
    "decision": "Horse Re-entry",
    "eventTitle": "CHEDA.GB.2025.0000001",
    "eventType": "Ched",
    "source": "IPAFFS to BTMS",
    "status": "VALIDATED"
  })
})

const tracesChedResourceEvent = (exchangedDocument, ched = {}) => ({
  resourceType: RESOURCE_TYPE.TRACES_CHED,
  message: JSON.stringify({
    resource: {
      id: 'CHEDP.GB.2026.8148251',
      created: '2025-01-01T09:00:00.000Z',
      updated: '2025-01-01T09:00:00.000Z',
      ched: { exchangedDocument, ...ched }
    }
  })
})

test('maps Traces Ched Resource Event', () => {
  const resourceEvents = [
    tracesChedResourceEvent(
      {
        identifier: 'CHEDP.GB.2026.8148251',
        documentStatusCode: '55'
      },
      { lastUpdated: '2026-09-09T09:16:18.000+00:00' }
    )
  ]

  const result = mapResourceEvents(undefined, 'CHEDP.GB.2026.8148251', resourceEvents)

  expect(result).toEqual([{
    created: '2026-09-09T09:16:18.000+00:00',
    eventTitle: 'CHEDP.GB.2026.8148251',
    eventType: 'Ched',
    source: 'TRACES to BTMS',
    status: 'Deleted'
  }])
})

test('maps an unknown Traces Ched status code', () => {
  const resourceEvents = [
    tracesChedResourceEvent({
      identifier: 'CHEDP.GB.2026.8148251',
      documentStatusCode: '999'
    })
  ]

  const result = mapResourceEvents(undefined, 'CHEDP.GB.2026.8148251', resourceEvents)

  expect(result[0].status).toBe('Unknown (999)')
})

const iuuNotificationResourceEvent = ({ reference, iuuOption, lastUpdated }) => ({
  resourceType: 'IuuNotification',
  message: JSON.stringify({
    resource: {
      id: reference,
      iuuNotification: { reference, iuuOption, lastUpdated }
    }
  })
})

test('maps Iuu Notification Resource Event', () => {
  const resourceEvents = [
    iuuNotificationResourceEvent({
      reference: 'IUU.GB.2026.0014581',
      iuuOption: 'IUUOK',
      lastUpdated: '2026-10-26T19:17:47.000+00:00'
    })
  ]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result).toEqual([{
    created: '2026-10-26T19:17:47.000+00:00',
    eventTitle: 'IUU.GB.2026.0014581',
    eventType: 'FisNotification',
    source: 'FIS to BTMS',
    status: 'Valid',
    statusClass: 'govuk-tag--green'
  }])
})

test('maps Iuu Notification Resource Event with no IUU option', () => {
  const resourceEvents = [
    iuuNotificationResourceEvent({
      reference: 'IUU.GB.2026.0014581',
      iuuOption: null,
      lastUpdated: '2026-10-26T19:17:47.000+00:00'
    })
  ]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result[0].status).toBe('In Progress')
  expect(result[0].statusClass).toBe('govuk-tag--yellow')
})

test('maps Gmr Resource Event', () => {
  const resourceEvents = [{
    resourceType: 'Gmr',
    message: JSON.stringify({
      resource: {
        id: 'GMRZ1A2B3C4D5',
        state: 'EMBARKED',
        plannedCrossing: { routeId: 'GBRFDPORT', departsAt: '2026-12-07T20:00:00' },
        checkedInCrossing: { routeId: 'GBRFDPORT', arrivesAt: '2026-12-09T14:30:00' },
        actualCrossing: { routeId: 'GBRFDPORT', arrivesAt: '2026-12-09T15:00:00' },
        updatedSource: '2026-12-07T21:05:00.000Z'
      }
    })
  }]

  const result = mapResourceEvents('24GB0Z8WEJ9ZBTL73A', undefined, resourceEvents)

  expect(result).toEqual([{
    eventType: 'Gmr',
    eventTitle: 'GMRZ1A2B3C4D5',
    source: 'GVMS to BTMS',
    state: 'EMBARKED',
    plannedDeparture: '2026-12-07T20:00:00',
    checkedInArrival: '2026-12-09T14:30:00',
    timeOfArrival: '2026-12-09T15:00:00',
    created: '2026-12-07T21:05:00.000Z'
  }])
})
