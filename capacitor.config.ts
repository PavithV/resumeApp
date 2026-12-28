import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // Placeholder, the final ID has to be fixed before the first release
  appId: 'org.example.cvset',
  appName: 'CVset',
  webDir: 'dist',
  plugins: {
    // Dark symbols, also in dark mode: the page is always bright
    SystemBars: { style: 'LIGHT' }
  }
}

export default config
