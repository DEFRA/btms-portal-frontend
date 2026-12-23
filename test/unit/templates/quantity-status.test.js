import { renderTemplate } from './template.test.helper.js'
import { QUANTITY_STATUSES, quantityStatusDescriptions } from '../../../src/models/model-constants.js'

const renderWithStatus = (quantityStatus) =>
  renderTemplate('includes/declaration-html.njk', {
    showQuantityStatus: true,
    customsDeclaration: {
      hasTracesChed: true,
      movementReferenceNumber: '25GBABCDEFGHIJKLMNOP',
      commodities: [
        {
          id: 'c1',
          itemNumber: 1,
          taricCommodityCode: '0807190050',
          goodsDescription: 'WHITE HONEYDEW',
          weightOrQuantity: 14145,
          decisions: [
            {
              id: 'd1',
              documentReference: 'GBCHD2026.7174423',
              match: true,
              authority: { text: 'PHSI', value: 'PHSI' },
              decision: 'Release - Inspection complete',
              quantityStatus
            }
          ]
        }
      ]
    }
  })

const getHeaders = (renderedDocument) =>
  [...renderedDocument.querySelectorAll('table.btms-declaration th')].map((th) => th.textContent)

describe('Quantity status column', () => {
  test.each([
    [QUANTITY_STATUSES.UNRESERVED, 'govuk-tag--grey'],
    [quantityStatusDescriptions.Reserved, 'govuk-tag--yellow'],
    [quantityStatusDescriptions.Consumed, 'govuk-tag--green']
  ])('renders %s as a %s tag', (status, modifier) => {
    const renderedDocument = renderWithStatus(status)

    const cell = renderedDocument.querySelectorAll('td')[4]

    expect(cell.textContent.trim()).toBe(status)
    expect(cell.querySelector('strong').getAttribute('class')).toContain(modifier)
  })

  test.each([
    ['undefined', undefined],
    ['null', null],
    ['an empty string', '']
  ])('renders nothing for %s', (_label, status) => {
    const renderedDocument = renderWithStatus(status)

    const cell = renderedDocument.querySelectorAll('table.btms-declaration td')[4]

    expect(cell.textContent.trim()).toBe('')
    expect(cell.querySelector('strong')).toBeNull()
  })

  test('renders the Quantity status header when enabled', () => {
    const renderedDocument = renderTemplate('includes/declaration-html.njk', {
      showQuantityStatus: true,
      customsDeclaration: { hasTracesChed: true, commodities: [] }
    })

    expect(getHeaders(renderedDocument)[4]).toBe('Quantity status')
  })

  test('does not show the Quantity status column when the feature is disabled', () => {
    const renderedDocument = renderTemplate('includes/declaration-html.njk', {
      showQuantityStatus: false,
      customsDeclaration: { hasTracesChed: true, commodities: [] }
    })

    expect(getHeaders(renderedDocument)).not.toContain('Quantity status')
  })

  test('does not show the Quantity status column when the declaration has no quantity status', () => {
    const renderedDocument = renderTemplate('includes/declaration-html.njk', {
      showQuantityStatus: true,
      customsDeclaration: { hasTracesChed: false, commodities: [] }
    })

    expect(getHeaders(renderedDocument)).not.toContain('Quantity status')
  })
})