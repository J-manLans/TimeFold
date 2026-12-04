import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// The gallery: every interface part in carry-over/ shown working, on a page of its own (`npm run gallery`). Its tests
// run with the repo's own `npm test`.
export default defineConfig({
  plugins: [svelte()],
  root: fileURLToPath(new URL('./gallery', import.meta.url)),
  server: {
    // Beside the app's dev server on 5173, never in its way
    port: 5174,
    open: true,
  },
})
