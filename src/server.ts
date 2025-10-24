import { createApp } from './app';
import { initializeZohoSDK } from './config';
import { logger } from './services/logger.service';

/**
 * Server entry point
 * Initializes Zoho SDK and starts Express server
 */
async function startServer(): Promise<void> {
  try {
    // Initialize Zoho CRM SDK
    logger.info('Initializing Zoho CRM SDK...');
    await initializeZohoSDK();
    
    // Create Express app
    const app = createApp();
    
    // Get port from environment
    const port = process.env['PORT'] || 3000;
    
    // Start server
    const server = app.listen(port, () => {
      logger.info(`NSPS-Zoho CRM Connector started successfully`, {
        port,
        environment: process.env['NODE_ENV'] || 'development',
        service: process.env['APP_NAME'] || 'zoho-crm-connector'
      });
    });

    // Graceful shutdown handling
    const gracefulShutdown = (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);
      
      server.close((err) => {
        if (err) {
          logger.error('Error during server shutdown:', err);
          process.exit(1);
        }
        
        logger.info('Server closed successfully');
        process.exit(0);
      });
      
      // Force close after 30 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });
    
    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();
