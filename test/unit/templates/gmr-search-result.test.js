import { renderTemplate } from './template.test.helper.js'

describe('GMR search result', () => {
  let renderedDocument

  test('Should render page', () => {
    const viewContext = {
      searchTerm: 'GMRA00000AB1',
      goodsVehicleMovement: {
        vehicleRegistrationNumber: "ABC 111",
        trailerRegistrationNumbers: [
          'ABC 222',
          'ABC 333'
        ],
        linkedCustomsDeclarations: [
          {
            isKnownMrn: true,
            mrn: '25GB00000000000001',
            knownMrnLink: '/search-result?searchTerm=25GB00000000000001',
            cdsStatus: 'In progress - Awaiting trader',
            btmsDecision: 'Hold - Decision not given',
            finalState: undefined
          },
          {
            isKnownMrn: false,
            mrn: '25GB00000000000002',
            knownMrnLink: undefined,
            cdsStatus: 'Unknown',
            btmsDecision: 'Unknown',
            finalState: undefined
          }
        ]
      }
    }

    renderedDocument = renderTemplate('gmr-search-result.njk', viewContext)

    expect(renderedDocument.documentElement.outerHTML).toContain('Showing result for')
    expect(renderedDocument.documentElement.outerHTML).toContain('GMRA00000AB1')
    expect(renderedDocument.documentElement.outerHTML).toContain('<span class="vehicle-number-plate vehicle-number-plate--front" aria-label="Vehicle registration number ABC 111">ABC 111</span>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 222">ABC 222</span>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 333">ABC 333</span>')

    expect(renderedDocument.documentElement.outerHTML).toContain('<a href="/search-result?searchTerm=25GB00000000000001">25GB00000000000001</a>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<span class="govuk-!-font-weight-bold govuk-tag govuk-tag--yellow">In progress - Awaiting trader</span>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<td class="govuk-table__cell">Hold - Decision not given</td>')

    expect(renderedDocument.documentElement.outerHTML).toContain('<div class="tooltiplink mrn--unknown" aria-describedby="25GB00000000000002" tabindex="0">25GB00000000000002<div class="mrn__tooltip" role="tooltip" id="25GB00000000000002">This MRN cannot be found in BTMS. The MRN may not have SPS goods associated with it or HMRC have not sent details of this MRN to BTMS.</div></div>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<span class="govuk-!-font-weight-bold govuk-tag govuk-tag--grey">Unknown</span>')
    expect(renderedDocument.documentElement.outerHTML).toContain('<td class="govuk-table__cell">Unknown</td>')
  })

  test.each([
    ['ABC 111', null, ['Not available']],
    ['ABC 111', [], ['Not available']],
    ['ABC 111', ['ABC 111'], ['Same as VRN']],
    ['ABC 111', ['ABC 222'], ['<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 222">ABC 222</span>']],
    ['ABC 111', ['ABC 111', 'ABC 222'], ['<span class="vehicle-number-plate vehicle-number-plate--front" aria-label="Vehicle registration number ABC 111">ABC 111</span>', '<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 222">ABC 222</span>']],
    [null, ['ABC 111'], ['<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 111">ABC 111</span>']],
    ['', ['ABC 111'], ['<span class="vehicle-number-plate vehicle-number-plate--rear" aria-label="Trailer registration number ABC 111">ABC 111</span>']]
  ])('Should render Trailer Registration Number', (vehicleRegNumber, trailRegNumbers, expectedContent) => {
    const viewContext = {
      searchTerm: 'GMRA00000AB1',
      goodsVehicleMovement: {
        vehicleRegistrationNumber: vehicleRegNumber,
        trailerRegistrationNumbers: trailRegNumbers,
        linkedCustomsDeclarations: []
      }
    }

    renderedDocument = renderTemplate('gmr-search-result.njk', viewContext)

    for (const content in expectedContent) {
      expect(renderedDocument.documentElement.outerHTML).toContain(content)
    }
  })
})
