process.env.TZ = 'GMT'

/**
 * @type {Config}
 */
export default {
  rootDir: '.',
  verbose: true,
  resetModules: true,
  clearMocks: true,
  silent: false,
  testMatch: ['<rootDir>/test/**/*.test.js'],
  reporters: ['default', ['github-actions', { silent: false }], 'summary'],
  setupFiles: ['<rootDir>/.jest/setup-file.js'],
  setupFilesAfterEnv: ['<rootDir>/.jest/setup-file-after-env.js'],
  collectCoverageFrom: ['src/**/*.js'],
  coveragePathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/.server',
    '<rootDir>/.public',
    '<rootDir>/src/client/javascripts/application.js',
    '<rootDir>/src/index.js',
    '<rootDir>/test'
  ],
  coverageDirectory: '<rootDir>/coverage',
  transform: {
    '^.+\\.m?js$': 'babel-jest'
  },
  transformIgnorePatterns: [
    `node_modules/(?!${[
      '@defra/hapi-tracing', // Supports ESM only
      '@csstools', // ESM-only CSS parsing packages, transitive deps via jsdom/cssstyle
      '(jsdom/node_modules/)?parse5', // ESM only, transitive dep of jsdom, may be nested
      '(jsdom/node_modules/)?entities', // ESM only, transitive dep of parse5, may be nested
      'stream-json', // ESM only
      'stream-chain' // ESM only, transitive dep of stream-json
    ].join('|')}/)`
  ],
  testTimeout: 7000
}

/**
 * @import { Config } from 'jest'
 */
