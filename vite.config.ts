import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Keep vendor code separate so lesson edits do not invalidate the renderer.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 30 },
            { name: 'ui', test: /node_modules/, priority: 20 },
            { name: 'lessons-en', test: /lib[\\/]course[\\/]en[\\/]/, priority: 10 },
            { name: 'lessons', test: /lib[\\/]course[\\/]/ },
            // The scene files stay out of this group: each lesson downloads its own.
            { name: 'studio', test: /lib[\\/]studio[\\/][^\\/]+$/ },
          ],
        },
      },
    },
  },
})
