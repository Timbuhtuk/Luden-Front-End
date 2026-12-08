import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import * as path from 'path'

export default defineConfig(({ command, mode }) => ({
    plugins: [react()],
    base: mode === 'pages' ? '/Luden-Front-End/' : '/',

    resolve: {
        alias: {
            '@app': path.resolve(__dirname, './src/app'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@components': path.resolve(__dirname, './src/components'),
            '@widgets': path.resolve(__dirname, './src/widgets'),
            '@features': path.resolve(__dirname, './src/features'),
            '@entities': path.resolve(__dirname, './src/entities'),
            '@shared': path.resolve(__dirname, './src/shared'),
        },
    },

    // 🧩 Dev proxy — тільки локально
    server: command === 'serve'
        ? {
            allowedHosts: ['unpreposterously-podgier-ute.ngrok-free.dev'],
            port: 5173,
            headers: {
                // Allow Google Sign-In to work with postMessage and window.closed
                'Cross-Origin-Opener-Policy': 'unsafe-none',
                'Cross-Origin-Embedder-Policy': 'unsafe-none',
            },
            proxy: {
                '/health': 'http://127.0.0.1:5195',
                '/api': {
                    target: 'http://127.0.0.1:5195',
                    changeOrigin: true,
                    secure: false,
                },
                '/uploads': {
                    target: 'http://127.0.0.1:5195',
                    changeOrigin: true,
                    secure: false,
                },
            },
        }
        : undefined,
}))
