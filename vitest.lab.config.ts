import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

/** Focused Lab coverage gate — statements/lines/functions ≥ 98%. */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: [
        'src/lab/**/*.test.ts',
        'src/labMelt.test.ts',
        'src/pageView.test.ts',
        'src/components/LabView.test.tsx',
        'src/App.test.tsx',
      ],
      coverage: {
        reportsDirectory: './coverage/lab',
        include: [
          'src/lab/posts.ts',
          'src/labMelt.ts',
          'src/pageView.ts',
          'src/components/LabView.tsx',
          'src/App.tsx',
        ],
        thresholds: {
          lines: 98,
          functions: 98,
          statements: 98,
          branches: 98,
        },
      },
    },
  }),
);
