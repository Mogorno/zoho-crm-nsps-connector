import { Request, Response, NextFunction } from 'express';
import { logError } from '../services/logger.service';

// Custom error class for application-specific errors
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly type: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, type: string = 'INTERNAL_ERROR', isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.type = type;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Error types mapping
export const ErrorTypes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  SERVICE_ERROR: 'SERVICE_ERROR',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
} as const;

export type ErrorType = typeof ErrorTypes[keyof typeof ErrorTypes];

/**
 * Centralized error handling middleware
 * Catches all errors and formats them according to NSPS standards
 */
export function errorHandler(error: Error, req: Request, res: Response, _next: NextFunction): void {
  // Log the error
  logError(error, {
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Handle different types of errors
  if (error instanceof AppError) {
    // Application-specific errors
    res.status(error.statusCode).json({
      message: error.message,
      error: error.message,
      type: error.type
    });
    return;
  }

  // Handle Zod validation errors
  if (error.name === 'ZodError') {
    res.status(422).json({
      message: 'Validation failed',
      error: 'Validation failed',
      type: ErrorTypes.VALIDATION_ERROR,
      details: (error as any).errors
    });
    return;
  }

  // Handle Zoho SDK errors
  if (error.name === 'SDKException' || error.message.includes('Zoho')) {
    res.status(503).json({
      message: 'External service error',
      error: 'Zoho CRM service unavailable',
      type: ErrorTypes.CONNECTION_ERROR
    });
    return;
  }

  // Handle network/connection errors
  if (error.message.includes('ECONNREFUSED') || 
      error.message.includes('ETIMEDOUT') || 
      error.message.includes('ENOTFOUND')) {
    res.status(503).json({
      message: 'Core service is not available',
      error: 'Connection timeout',
      type: ErrorTypes.CONNECTION_ERROR
    });
    return;
  }

  // Handle rate limiting errors
  if (error.message.includes('rate limit') || error.message.includes('429')) {
    res.status(429).json({
      message: 'Too many requests to API Core',
      error: 'Rate limit exceeded',
      type: ErrorTypes.RATE_LIMIT_ERROR
    });
    return;
  }

  // Handle syntax errors (malformed JSON)
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      message: 'Invalid request format',
      error: 'Malformed JSON',
      type: ErrorTypes.VALIDATION_ERROR
    });
    return;
  }

  // Default to internal server error
  res.status(500).json({
    message: 'API Core HTTP error',
    error: 'Internal server error',
    type: ErrorTypes.SERVICE_ERROR
  });
}

/**
 * Middleware to handle 404 errors for undefined routes
 */
export function notFoundHandler(_req: Request, res: Response, _next: NextFunction): void {
  res.status(404).json({
    message: 'Resource not found',
    error: 'Not found',
    type: ErrorTypes.VALIDATION_ERROR
  });
}

/**
 * Middleware to handle unsupported HTTP methods
 */
export function methodNotAllowedHandler(_req: Request, res: Response, _next: NextFunction): void {
  res.status(405).json({
    message: 'Method not allowed',
    error: 'Method not allowed',
    type: ErrorTypes.VALIDATION_ERROR
  });
}

/**
 * Async error wrapper to catch errors in async route handlers
 */
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
