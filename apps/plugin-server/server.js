const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3002;

// Allow Next.js shell (port 3000) to load import map and plugin bundles
app.use(cors({ origin: 'http://localhost:3000' }));

// Serve plugin bundles from plugin-offers/dist/
app.use('/plugins', express.static(
  path.resolve(__dirname, '../plugin-offers/dist'),
  { setHeaders: (res) => res.setHeader('Content-Type', 'application/javascript') }
));

// Serve import-map.json — this is what the shell's <script type="importmap"> fetches
// In production: this file lives in S3, CloudFront serves it, and invalidation propagates in ~30s
app.get('/import-map.json', (req, res) => {
  res.json({
    imports: {
      'latest-offers': 'http://localhost:3002/plugins/latest-offers.js'
    }
  });
});

app.listen(PORT, () => {
  console.log(`[plugin-server] running on http://localhost:${PORT}`);
  console.log(`[plugin-server] import map: http://localhost:${PORT}/import-map.json`);
  console.log(`[plugin-server] plugin bundle: http://localhost:${PORT}/plugins/latest-offers.js`);
});
