import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // Can never change after the first release, see android/app/build.gradle
  appId: 'de.pavith.cvset',
  appName: 'CVset',
  webDir: 'dist',
  plugins: {
    // Dark symbols, also in dark mode: the page is always bright
    SystemBars: { style: 'LIGHT' }
  }
}

export default config
