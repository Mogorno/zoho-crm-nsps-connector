import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logAuthFailure } from '../services/logger.service';

/**
 * Middleware to verify Bearer token authentication
 * Validates the Authorization header against the configured API_TOKEN
 */
export function verifyBearerToken(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      logAuthFailure('Missing Authorization header', req.ip);
      res.status(401).json({
        message: 'Authentication failed',
        error: 'Missing Authorization header',
        type: 'AUTHENTICATION_ERROR'
      });
      return;
    }
    
    if (!authHeader.startsWith('Bearer ')) {
      logAuthFailure('Invalid Authorization header format', req.ip);
      res.status(401).json({
        message: 'Authentication failed',
        error: 'Invalid Authorization header format',
        type: 'AUTHENTICATION_ERROR'
      });
      return;
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      logAuthFailure('Empty token', req.ip);
      res.status(401).json({
        message: 'Authentication failed',
        error: 'Empty token',
        type: 'AUTHENTICATION_ERROR'
      });
      return;
    }
    
    if (token !== config.API_TOKEN) {
      logAuthFailure('Invalid token', req.ip);
      res.status(401).json({
        message: 'Authentication failed',
        error: 'Invalid API token',
        type: 'AUTHENTICATION_ERROR'
      });
      return;
    }
    
    // Authentication successful
    next();
  } catch (error) {
    logAuthFailure('Authentication middleware error', req.ip);
    res.status(401).json({
      message: 'Authentication failed',
      error: 'Internal authentication error',
      type: 'AUTHENTICATION_ERROR'
    });
  }
}
