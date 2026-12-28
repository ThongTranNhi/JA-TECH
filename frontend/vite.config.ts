import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { JA_TECH_API_PROXY_TARGET: target } = loadEnv(mode, process.cwd(), 'JA_TECH_API_PROXY_TARGET')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: target ? { '/api/v1': { target, changeOrigin: true } } : undefined,
    },
  }
})
