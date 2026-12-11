import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' deixa o build funcionar em qualquer hospedagem estática,
// inclusive GitHub Pages em subpasta (https://usuario.github.io/repositorio/)
export default defineConfig({
  base: './',
  plugins: [react()],
})
