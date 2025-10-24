import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config';
import { httpLogStream } from './services/logger.service';
import { verifyBearerToken } from './middlewares/auth.middleware';
import { errorHandler, notFoundHandler, methodNotAllowedHandler } from './middlewares/error.middleware';
import { nspsController } from './controllers/nsps.controller';

/**
 * Express application configuration
 * Sets up middleware chain and routes
 */
export function createApp(): express.Application {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(cors({
    origin: config.NODE_ENV === 'production' ? false : true,
    credentials: true
  }));

  // Request logging
  app.use(morgan('combined', { stream: httpLogStream }));

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Health check endpoint (no auth required)
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: config.APP_NAME,
      version: process.env['npm_package_version'] || '1.0.0'
    });
  });

  // NSPS event processing endpoint (requires authentication)
  app.post('/process-event', verifyBearerToken, nspsController.processEvent);

  // Handle unsupported methods on existing routes
  app.all('/process-event', methodNotAllowedHandler);

  // 404 handler for undefined routes
  app.use(notFoundHandler);

  // Global error handler (must be last)
  app.use(errorHandler);

  return app;
}
