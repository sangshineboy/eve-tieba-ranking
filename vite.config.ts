import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { version } from './package.json'

const release = { version, build: Date.now() }

export default defineConfig({
  define: {
    __RELEASE__: JSON.stringify(release),
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'site-version',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify(release),
        })
      },
    },
  ],
  base: './',
})
