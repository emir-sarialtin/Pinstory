import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// vite config, we just add react and tailwind plugins
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
