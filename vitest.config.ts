import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/domain/, replacement: path.resolve(__dirname, 'src/domain') },
      { find: /^@\/application/, replacement: path.resolve(__dirname, 'src/application') },
      { find: /^@\/infrastructure/, replacement: path.resolve(__dirname, 'src/infrastructure') },
      { find: /^@\/presentation/, replacement: path.resolve(__dirname, 'src/presentation') },
      { find: '@/lib', replacement: path.resolve(__dirname, 'lib') },
      { find: '@/src', replacement: path.resolve(__dirname, 'src') },
      { find: '@', replacement: path.resolve(__dirname) },
    ],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./lib/test/setup.ts'],
    include: [
      'src/**/*.test.{ts,tsx}',
      'lib/**/*.test.{ts,tsx}',
      'components/**/*.test.{ts,tsx}',
      'app/**/*.test.{ts,tsx}',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}'],
      exclude: ['**/*.test.*', '**/*.spec.*', '**/types.ts', '**/index.ts'],
      thresholds: {
        statements: 80,
        functions: 80,
        branches: 80,
        lines: 80,
      },
    },
  },
});
