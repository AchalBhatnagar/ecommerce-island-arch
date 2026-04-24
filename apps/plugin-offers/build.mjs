import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/latest-offers.ts'],
  bundle: true,
  format: 'esm',
  outfile: 'dist/latest-offers.js',
  minify: false, // keep readable for dev; set true for prod
  external: [], // Lit is bundled — no external deps
});

console.log('[plugin-offers] bundle written to dist/latest-offers.js');
