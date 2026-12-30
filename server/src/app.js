// Express app: middleware ka order maayne rakhta hai (upar se neeche chalte hain).
// server.js is app ko listen karwata hai.
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import categoryRoutes from './modules/categories/category.routes.js';
import productRoutes from './modules/products/product.routes.js';
import supplierRoutes from './modules/suppliers/supplier.routes.js';
import customerRoutes from './modules/customers/customer.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import salesRoutes from './modules/sales/sales.routes.js';
import purchaseRoutes from './modules/purchases/purchases.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import documentRoutes from './modules/documents/document.routes.js';
import organizationRoutes from './modules/organizations/organization.routes.js';
import reportRoutes from './modules/reports/reports.routes.js';
import anomalyRoutes from './modules/anomalies/anomaly.routes.js';
import forecastRoutes from './modules/forecast/forecast.routes.js';
import invoiceRoutes from './modules/invoices/invoice.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiters.js';

const app = express();
const corsOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set('trust proxy', env.TRUST_PROXY); // proxy ke peeche asli client IP (rate limiter ke liye)
app.disable('x-powered-by');
app.use(helmet()); // security headers
app.use(cors({ origin: corsOrigins, credentials: true })); // cookie ke liye explicit origins
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser()); // refresh token cookie parhne ke liye
app.use(pinoHttp({ logger })); // har request ka log

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', apiRateLimiter);

// Har module ka apna router
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/organizations', organizationRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/sales', salesRoutes);
app.use('/api/v1/purchases', purchaseRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/ai' , aiRoutes);
app.use('/api/v1/document' , documentRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/anomalies', anomalyRoutes);
app.use('/api/v1/forecast', forecastRoutes);
app.use('/api/v1/invoice-scans', invoiceRoutes);

// Sab se aakhir mein: pehle 404, phir error handler
app.use(notFound);
app.use(errorHandler);

export default app;
