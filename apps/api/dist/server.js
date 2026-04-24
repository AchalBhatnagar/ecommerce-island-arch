"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const pino_http_1 = __importDefault(require("pino-http"));
const catalog_router_1 = require("./domains/catalog/catalog.router");
// TODO Phase 6: import checkoutRouter
// TODO Phase 6: import adminRouter
// RESERVED: identityRouter — out of scope v1
const app = (0, express_1.default)();
exports.app = app;
const PORT = process.env.PORT ?? 4000;
// Structured JSON logging via Pino (see Solution Approach §9)
app.use((0, pino_http_1.default)());
// TODO: restrict CORS origin to shell URL in production
app.use((0, cors_1.default)({ origin: process.env.SHELL_URL ?? 'http://localhost:3000' }));
app.use(express_1.default.json());
// TODO Phase 6: AWS X-Ray middleware
// import AWSXRay from 'aws-xray-sdk';
// app.use(AWSXRay.express.openSegment('rimss-api'));
// Health check — used by ECS Fargate health check target
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'rimss-api' }));
// Domain routers
app.use('/api/catalog', catalog_router_1.catalogRouter);
// app.use('/api/checkout', checkoutRouter);  // TODO Phase 6
// app.use('/api/admin', adminRouter);         // TODO Phase 6
// TODO Phase 6: app.use(AWSXRay.express.closeSegment());
app.listen(PORT, () => {
    console.log(`[rimss-api] listening on http://localhost:${PORT}`);
});
