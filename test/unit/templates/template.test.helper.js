import { fileURLToPath } from 'node:url'
import path from 'path'
import nunjucks from 'nunjucks'
import globalJsdom from 'global-jsdom'
import * as filters from '../../../src/plugins/template-renderer/filters/filters.js'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const nunjucksTestEnv = nunjucks.configure(
  [
    path.normalize(
      path.resolve(dirname, '../../../node_modules/govuk-frontend/dist')
    ),
    path.normalize(path.resolve(dirname, '../../../src/templates')),
    path.normalize(
      path.resolve(dirname, '../../../node_modules/@ministryofjustice/frontend')
    )
  ],
  {
    trimBlocks: true,
    lstripBlocks: true
  }
)

nunjucksTestEnv.addGlobal('getAssetPath', (asset) => {
  return asset
})

Object.entries(filters).forEach(([name, filter]) => {
  nunjucksTestEnv.addFilter(name, filter)
})

const renderTemplate = (template, viewContext) => {
  globalJsdom(nunjucksTestEnv.render(template, viewContext))

  return document
}

export { renderTemplate }
