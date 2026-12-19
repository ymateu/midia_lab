import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' deixa o build funcionar em qualquer hospedagem estática
export default defineConfig({
  plugins: [react()],
  base: './',
})
