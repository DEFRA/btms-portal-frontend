import path from 'path'
import { fileURLToPath } from 'node:url'
import nunjucks from 'nunjucks'
import globalJsdom from 'global-jsdom'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const env = nunjucks.configure(
  [
    path.normalize(path.resolve(dirname, '../../../node_modules/govuk-frontend/dist')),
    path.normalize(path.resolve(dirname, '../../../src/templates')),
    path.normalize(path.resolve(dirname, '../../../node_modules/@ministryofjustice/frontend'))
  ],
  { trimBlocks: true, lstripBlocks: true }
)

const renderDatePicker = (params) => {
  const rendered = env.renderString(
    `{% from "moj/components/date-picker/macro.njk" import mojDatePicker %}{{ mojDatePicker(params) }}`,
    { params }
  )
  globalJsdom(rendered)

  return document.querySelectorAll('input.moj-js-datepicker-input')
}

describe('mojDatePicker template override', () => {
  test('renders without attributes by default', () => {
    const inputs = renderDatePicker({ id: 'test-date', name: 'testDate', label: { text: 'Test date' } })
    expect(inputs).toHaveLength(1)
    expect(inputs[0]).not.toHaveAttribute('readonly')
  })

  test('passes attributes to the input element', () => {
    const inputs = renderDatePicker({
      id: 'test-date',
      name: 'testDate',
      label: { text: 'Test date' },
      attributes: { readonly: '' }
    })
    expect(inputs).toHaveLength(1)
    expect(inputs[0]).toHaveAttribute('readonly')
  })
})
