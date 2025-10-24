import { NSPSEventSchema, EventTypeSchema, ValidationResult, ValidationError, NSPSEvent } from '../models/nsps.model';
import { ZodError } from 'zod';

/**
 * Validates NSPS event data using Zod schemas
 * @param data Raw event data from request body
 * @returns ValidationResult with success status and parsed data or errors
 */
export function validateNSPSEvent(data: any): ValidationResult {
  try {
    // First validate the basic event structure
    const event = NSPSEventSchema.parse(data);
    
    // Then validate the event type
    EventTypeSchema.parse(event.data.event_type);
    
    return {
      success: true,
      data: event
    };
  } catch (error) {
    if (error instanceof ZodError) {
      const validationErrors: ValidationError[] = error.errors.map(err => ({
        loc: err.path,
        msg: err.message,
        type: err.code
      }));
      
      return {
        success: false,
        errors: validationErrors
      };
    }
    
    // Handle unexpected errors
    return {
      success: false,
      errors: [{
        loc: ['unknown'],
        msg: 'Unexpected validation error',
        type: 'unexpected_error'
      }]
    };
  }
}

/**
 * Validates required fields for specific event types
 * @param event Parsed NSPS event
 * @returns Array of missing required field errors
 */
export function validateRequiredFields(event: NSPSEvent): ValidationError[] {
  const errors: ValidationError[] = [];
  
  // Check for required account_info fields
  if (!event.pb_data.account_info) {
    errors.push({
      loc: ['pb_data', 'account_info'],
      msg: 'account_info is required',
      type: 'missing_field'
    });
    return errors;
  }
  
  const accountInfo = event.pb_data.account_info;
  
  // Validate required fields based on event type
  switch (event.data.event_type) {
    case 'SIM/Updated':
    case 'SIM/Created':
    case 'SIM/Replaced':
      // These events require sim_info
      if (!event.pb_data.sim_info) {
        errors.push({
          loc: ['pb_data', 'sim_info'],
          msg: 'sim_info is required for this event type',
          type: 'missing_field'
        });
      }
      break;
      
    case 'SIM/Deleted':
      // SIM/Deleted doesn't require sim_info but should have account info
      break;
  }
  
  // Validate account_info required fields
  if (!accountInfo.id) {
    errors.push({
      loc: ['pb_data', 'account_info', 'id'],
      msg: 'account_info.id is required',
      type: 'missing_field'
    });
  }
  
  if (!accountInfo.i_account) {
    errors.push({
      loc: ['pb_data', 'account_info', 'i_account'],
      msg: 'account_info.i_account is required',
      type: 'missing_field'
    });
  }
  
  return errors;
}

/**
 * Validates IMSI format (15 digits)
 * @param imsi IMSI string to validate
 * @returns true if valid, false otherwise
 */
export function validateIMSI(imsi: string): boolean {
  return /^[0-9]{15}$/.test(imsi);
}

/**
 * Validates MSISDN format (basic phone number validation)
 * @param msisdn MSISDN string to validate
 * @returns true if valid, false otherwise
 */
export function validateMSISDN(msisdn: string): boolean {
  // Basic validation - should be numeric and reasonable length
  return /^[0-9]{7,15}$/.test(msisdn);
}

/**
 * Validates email format
 * @param email Email string to validate
 * @returns true if valid, false otherwise
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitizes string input by trimming whitespace and removing null/undefined
 * @param value Input value
 * @returns Sanitized string or undefined
 */
export function sanitizeString(value: any): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  
  const str = String(value).trim();
  return str.length > 0 ? str : undefined;
}

/**
 * Sanitizes number input
 * @param value Input value
 * @returns Sanitized number or undefined
 */
export function sanitizeNumber(value: any): number | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  
  const num = Number(value);
  return isNaN(num) ? undefined : num;
}

/**
 * Sanitizes boolean input
 * @param value Input value
 * @returns Sanitized boolean or undefined
 */
export function sanitizeBoolean(value: any): boolean | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  
  if (typeof value === 'boolean') {
    return value;
  }
  
  if (typeof value === 'string') {
    const lower = value.toLowerCase();
    if (lower === 'true' || lower === '1' || lower === 'yes') {
      return true;
    }
    if (lower === 'false' || lower === '0' || lower === 'no') {
      return false;
    }
  }
  
  return undefined;
}
