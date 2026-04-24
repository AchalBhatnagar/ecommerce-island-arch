import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { catalogRouter } from './domains/catalog/catalog.router';
import { checkoutRouter } from './domains/checkout/checkout.router';
// TODO Phase 6: import adminRouter
// RESERVED: identityRouter — out of scope v1

const app = express();
const PORT = process.env.PORT ?? 4000;

// Structured JSON logging via Pino (see Solution Approach §9)
app.use(pinoHttp());

// TODO: restrict CORS origin to shell URL in production
app.use(cors({ origin: process.env.SHELL_URL ?? 'http://localhost:3000' }));
app.use(express.json());

// TODO Phase 6: AWS X-Ray middleware
// import AWSXRay from 'aws-xray-sdk';
// app.use(AWSXRay.express.openSegment('rimss-api'));

// Health check — used by ECS Fargate health check target
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'rimss-api' }));

// Domain routers
app.use('/api/catalog', catalogRouter);
app.use('/api/checkout', checkoutRouter);
// app.use('/api/admin', adminRouter);         // TODO Phase 6

// TODO Phase 6: app.use(AWSXRay.express.closeSegment());

app.listen(PORT, () => {
  console.log(`[rimss-api] listening on http://localhost:${PORT}`);
});

export { app }; // exported for supertest in tests
