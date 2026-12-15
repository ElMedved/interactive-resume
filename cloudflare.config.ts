import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'interactive-resume',
    compatibilityDate: '2026-12-07',
    domains: ['cv.jackmyers.uk'],
    workersDev: false,
    assets: {
      notFoundHandling: 'single-page-application',
    },
  },
});
