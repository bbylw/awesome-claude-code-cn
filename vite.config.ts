import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  // Relative base: works at the domain root and under a GitHub Pages
  // project subpath (https://<owner>.github.io/<repo>/), so bundled
  // CSS/JS and public assets resolve correctly in both places.
  base: './',
  plugins: [tailwindcss() as never],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        docs: 'docs.html',
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
})
