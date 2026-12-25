/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), svelte(), svelteTesting()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    include: [
      'app/**/*.{test,spec}.{js,ts}',
      'core/**/*.{test,spec}.{js,ts}',
      'feature/**/*.{test,spec}.{js,ts}',
    ],
    restoreMocks: true,
  },
});
