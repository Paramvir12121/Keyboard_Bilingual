import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        // Remove debugging output from production builds, but keep warnings and errors
        drop_console: ['log', 'info', 'debug'],
      },
    },
  },
})
