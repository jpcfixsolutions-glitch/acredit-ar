import { readdirSync } from 'node:fs'
import { loadEnv } from 'vite'
import { publicConfig } from './src/config.ts'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
const root = fileURLToPath(new URL('.', import.meta.url))
export default defineConfig(({ command, mode }) => {
  publicConfig(loadEnv(mode, root, 'VITE_API_URL').VITE_API_URL)
  return {
    envPrefix: [],
    define: { 'import.meta.env.LOCAL_REVIEW': JSON.stringify(command === 'serve') },
    plugins: [
      react(),
      tailwind(),
      {
        name: 'review-isolation',
        configResolved(config) {
          const allowed = new Set(['marca.svg', 'inter-LICENSE.txt', 'manrope-LICENSE.txt'])
          if (
            config.publicDir &&
            readdirSync(config.publicDir, { withFileTypes: true }).some(
              (file) => !file.isFile() || !allowed.has(file.name),
            )
          )
            throw new Error('Revisá la lista de archivos públicos permitidos.')
        },
        generateBundle(_, files) {
          for (const output of Object.values(files)) {
            if (
              output.type === 'chunk' &&
              Object.keys(output.modules).some((id) =>
                /\/(?:references?|src\/development)\//.test(id.replaceAll('\\', '/')),
              )
            )
              this.error('El paquete contiene módulos de revisión.')
          }
        },
      },
    ],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      host: '127.0.0.1',
      strictPort: true,
      fs: {
        allow: [root, fileURLToPath(new URL('../node_modules', import.meta.url))],
        deny: [
          '.env',
          '.env.*',
          '**/.git/**',
          '*.{crt,pem,key,pfx}',
          '**/reference/**',
          '**/references/**',
        ],
      },
    },
    test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] },
  }
})
