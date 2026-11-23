import { defineConfig } from 'vitest/config'

// Logic tests run in Node; a test that needs a page says so with `// @vitest-environment jsdom`.
export default defineConfig({
  test: {
    include: ['test/**/*.test.js']
  }
})
