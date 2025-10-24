import { Request, Response } from 'express';
import { NSPSEvent, EventType } from '../models/nsps.model';
import { validateNSPSEvent, validateRequiredFields } from '../utils/validator';
import { zohoService } from '../services/zoho.service';
import { createSuccessResponse, createValidationErrorResponse } from '../services/nsps.service';
import { logEvent, logValidationError } from '../services/logger.service';
import { asyncHandler } from '../middlewares/error.middleware';

/**
 * NSPS Controller for handling event processing
 * Routes incoming NSPS events to appropriate handlers
 */
export class NSPSController {
  /**
   * Process incoming NSPS event
   * POST /process-event
   */
  processEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    try {
      // Validate event structure
      const validationResult = validateNSPSEvent(req.body);
      
      if (!validationResult.success) {
        logValidationError(validationResult.errors!, req.body.data?.event_type);
        res.status(422).json(createValidationErrorResponse(
          'Validation failed',
          validationResult.errors
        ));
        return;
      }

      const event = validationResult.data!;
      
      // Validate required fields for the specific event type
      const requiredFieldErrors = validateRequiredFields(event);
      if (requiredFieldErrors.length > 0) {
        logValidationError(requiredFieldErrors, event.data.event_type);
        res.status(422).json(createValidationErrorResponse(
          'Validation failed',
          requiredFieldErrors
        ));
        return;
      }

      // Log the received event
      logEvent(event.data.event_type, event.event_id, {
        i_account: event.pb_data.account_info?.i_account,
        i_sim_card: event.pb_data.sim_info?.i_sim_card,
        i_pb: event.pb_data.account_info?.id
      });

      // Route to appropriate event handler
      await this.routeEvent(event);

      // Send success response
      res.status(202).json(createSuccessResponse());
      
    } catch (error) {
      // Error will be handled by error middleware
      throw error;
    }
  });

  /**
   * Route event to appropriate handler based on event type
   * @param event Parsed NSPS event
   */
  private async routeEvent(event: NSPSEvent): Promise<void> {
    const eventType = event.data.event_type as EventType;

    switch (eventType) {
      case 'SIM/Updated':
        await zohoService.handleSimUpdated(event);
        break;
        
      case 'SIM/Created':
        await zohoService.handleSimCreated(event);
        break;
        
      case 'SIM/Deleted':
        await zohoService.handleSimDeleted(event);
        break;
        
      case 'SIM/Replaced':
        await zohoService.handleSimReplaced(event);
        break;
        
      default:
        throw new Error(`Unsupported event type: ${eventType}`);
    }
  }
}

// Export controller instance
export const nspsController = new NSPSController();
