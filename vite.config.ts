/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/ and https://v2.tauri.app/start/frontend/vite/
export default defineConfig({
  plugins: [svelte()],
  // $lib is src/lib and $tests is tests, from anywhere; tsconfig.app.json says the same for TypeScript
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
      $tests: fileURLToPath(new URL('./tests', import.meta.url)),
    },
  },
  // The app runs only in WebKitGTK and WebView2, both new enough for light-dark(); an older target makes the build
  // rewrite it into a version the theme button cannot switch
  build: {
    cssTarget: ['chrome123', 'safari17.5'],
  },
  // npm run coverage: which lines and branches of the app's logic the tests reach. Components are checked by hand, and
  // the carry-over's parts are copies of the app's, so neither is counted
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      reporter: ['text-summary', 'html'],
    },
  },
  // Keep Rust's compile errors on screen when Vite starts
  clearScreen: false,
  server: {
    // Tauri's window loads this port (devUrl in tauri.conf.json): fail if it is taken rather than move
    port: 5173,
    strictPort: true,
    // Rust's build writes into src-tauri; reloading the page for it would be noise
    watch: { ignored: ['**/src-tauri/**'] },
  },
})
