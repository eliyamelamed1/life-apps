import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The fonts and the made-up clothes drawings are shared with the Onlook design project (../../onlook/public),
// so no picture is kept twice in this repo.
export default defineConfig({ base: './', publicDir: '../../onlook/public', plugins: [react()] })
