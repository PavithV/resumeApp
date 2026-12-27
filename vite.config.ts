import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // The oldest supported system is Android 9, whose WebView can be this old
  // when it was never updated
  build: { target: 'chrome69' },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] }
})
