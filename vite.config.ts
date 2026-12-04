import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: process.env.AURVED_INSTITUTION_BASE || '/aurved-admin/',
  // Older phones: iOS 14 and Chrome 80 and up. The default needs iOS 16.4.
  build: {
    target: ['es2019', 'chrome80', 'safari14', 'firefox78', 'edge88'],
    rolldownOptions: {
      input: {
        institution: fileURLToPath(new URL('./index.html', import.meta.url)),
        ...(mode === 'institution' ? {} : { superAdmin: fileURLToPath(new URL('./super-admin/index.html', import.meta.url)) }),
      },
    },
  },
}))
