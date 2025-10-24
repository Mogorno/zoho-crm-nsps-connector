import { ErrorType, ErrorTypes } from '../middlewares/error.middleware';

/**
 * NSPS-compliant response formatting service
 * Handles formatting of success and error responses according to NSPS standards
 */

// Success response interface
export interface SuccessResponse {
  message: string;
}

// Error response interface
export interface ErrorResponse {
  message: string;
  error: string;
  type: ErrorType;
  details?: any;
}

/**
 * Creates a success response for event processing
 * @param message Optional custom message
 * @returns SuccessResponse object
 */
export function createSuccessResponse(message?: string): SuccessResponse {
  return {
    message: message || 'Event accepted for processing'
  };
}

/**
 * Creates an authentication error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createAuthErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'Authentication failed',
    error: 'Invalid API token',
    type: ErrorTypes.AUTHENTICATION_ERROR
  };
}

/**
 * Creates a validation error response
 * @param message Optional custom message
 * @param details Optional validation details
 * @returns ErrorResponse object
 */
export function createValidationErrorResponse(message?: string, details?: any): ErrorResponse {
  return {
    message: message || 'Validation failed',
    error: 'Validation failed',
    type: ErrorTypes.VALIDATION_ERROR,
    details
  };
}

/**
 * Creates a service error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createServiceErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'API Core HTTP error',
    error: 'Internal server error',
    type: ErrorTypes.SERVICE_ERROR
  };
}

/**
 * Creates a connection error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createConnectionErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'Core service is not available',
    error: 'Connection timeout',
    type: ErrorTypes.CONNECTION_ERROR
  };
}

/**
 * Creates a rate limit error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createRateLimitErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'Too many requests to API Core',
    error: 'Rate limit exceeded',
    type: ErrorTypes.RATE_LIMIT_ERROR
  };
}

/**
 * Creates an internal error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createInternalErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'API Core HTTP error',
    error: 'Internal server error',
    type: ErrorTypes.INTERNAL_ERROR
  };
}

/**
 * Creates a not found error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createNotFoundErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'Resource not found',
    error: 'Not found',
    type: ErrorTypes.VALIDATION_ERROR
  };
}

/**
 * Creates a method not allowed error response
 * @param message Optional custom message
 * @returns ErrorResponse object
 */
export function createMethodNotAllowedErrorResponse(message?: string): ErrorResponse {
  return {
    message: message || 'Method not allowed',
    error: 'Method not allowed',
    type: ErrorTypes.VALIDATION_ERROR
  };
}

/**
 * Generic error response creator
 * @param type Error type
 * @param message Optional custom message
 * @param details Optional error details
 * @returns ErrorResponse object
 */
export function createErrorResponse(type: ErrorType, message?: string, details?: any): ErrorResponse {
  const baseResponses = {
    [ErrorTypes.AUTHENTICATION_ERROR]: createAuthErrorResponse,
    [ErrorTypes.VALIDATION_ERROR]: createValidationErrorResponse,
    [ErrorTypes.SERVICE_ERROR]: createServiceErrorResponse,
    [ErrorTypes.CONNECTION_ERROR]: createConnectionErrorResponse,
    [ErrorTypes.RATE_LIMIT_ERROR]: createRateLimitErrorResponse,
    [ErrorTypes.INTERNAL_ERROR]: createInternalErrorResponse
  };

  const response = baseResponses[type](message);
  if (details) {
    response.details = details;
  }
  
  return response;
}

/**
 * Maps HTTP status codes to appropriate error types
 * @param statusCode HTTP status code
 * @returns Corresponding ErrorType
 */
export function mapStatusCodeToErrorType(statusCode: number): ErrorType {
  switch (statusCode) {
    case 401:
      return ErrorTypes.AUTHENTICATION_ERROR;
    case 404:
    case 405:
    case 422:
      return ErrorTypes.VALIDATION_ERROR;
    case 429:
      return ErrorTypes.RATE_LIMIT_ERROR;
    case 500:
      return ErrorTypes.SERVICE_ERROR;
    case 503:
      return ErrorTypes.CONNECTION_ERROR;
    default:
      return ErrorTypes.INTERNAL_ERROR;
  }
}
