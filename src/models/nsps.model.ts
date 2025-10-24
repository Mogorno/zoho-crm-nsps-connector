import { z } from 'zod';

// Allowed event types
export const ALLOWED_EVENT_TYPES = [
  'SIM/Updated',
  'SIM/Created', 
  'SIM/Deleted',
  'SIM/Replaced'
] as const;

// Enums for NSPS Event Types
export const EventTypeSchema = z.enum(ALLOWED_EVENT_TYPES);
export type EventType = z.infer<typeof EventTypeSchema>;

// Enums for AccountInfo
export const BillStatusSchema = z.enum(['active', 'suspended', 'inactive', 'terminated']);
export const BillingModelSchema = z.enum(['debit_account', 'recharge_voucher', 'credit_account', 'alias', 'beneficiary']);
export const AccountStatusSchema = z.enum([
  'active',
  'customer_exported',
  'expired',
  'quarantine',
  'screening',
  'closed',
  'inactive',
  'customer_suspended',
  'customer_limited',
  'customer_provisionally_terminated',
  'blocked',
  'customer_blocked',
  'not_yet_active',
  'credit_exceeded',
  'overdraft',
  'customer_has_no_available_funds',
  'customer_credit_exceed',
  'zero_balance',
  'customer_suspension_delayed',
  'customer_limiting_delayed',
  'frozen'
]);

export type BillStatus = z.infer<typeof BillStatusSchema>;
export type BillingModel = z.infer<typeof BillingModelSchema>;
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

// Enum for SIM
export const SimStatusSchema = z.enum(['available', 'reserved', 'used', 'disposed']);

export type SimStatus = z.infer<typeof SimStatusSchema>;

// TypeScript interfaces for NSPS event structure
export interface SimInfo {
  i_sim_card: number;
  imsi: string;
  msisdn: string;
  status?: SimStatus | undefined;
}

export interface AccountInfo {
  firstname: string;
  lastname: string;
  email?: string | undefined;
  phone1?: string | undefined;
  bill_status?: BillStatus | undefined;
  billing_model?: BillingModel | undefined;
  blocked?: boolean | undefined;
  product_name?: string | undefined;
  status?: AccountStatus | undefined;
  i_account?: number | undefined;
  id: string;
}

export interface PBData {
  account_info?: AccountInfo | undefined;
  sim_info?: SimInfo | undefined;
  prev_sim_info?: SimInfo | undefined;
}

export interface EventData {
  event_type: EventType;
  variables?: Record<string, any> | undefined;
}

export interface NSPSEvent {
  event_id: string;
  data: EventData;
  pb_data: PBData;
  handler_id: string;
  created_at?: string | undefined;
  updated_at?: string | undefined;
  status: string;
}

// Zod validation schemas
export const SimInfoSchema = z.object({
  i_sim_card: z.number(),
  imsi: z.string(),
  msisdn: z.string(),
  status: SimStatusSchema.optional(),
});

export const AccountInfoSchema = z.object({
  firstname: z.string(),
  lastname: z.string(),
  email: z.string().email().optional(),
  phone1: z.string().optional(),
  bill_status: BillStatusSchema.optional(),
  billing_model: BillingModelSchema.optional(),
  blocked: z.boolean().optional(),
  product_name: z.string().optional(),
  status: AccountStatusSchema.optional(),
  i_account: z.number().optional(),
  id: z.string()
});

export const PBDataSchema = z.object({
  account_info: AccountInfoSchema.optional(),
  sim_info: SimInfoSchema.optional(),
  prev_sim_info: SimInfoSchema.optional(),
});

export const EventDataSchema = z.object({
  event_type: EventTypeSchema,
  variables: z.record(z.any()).optional(),
});

export const NSPSEventSchema = z.object({
  event_id: z.string(),
  data: EventDataSchema,
  pb_data: PBDataSchema,
  handler_id: z.string(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  status: z.string(),
});

// Validation error types
export interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export type ValidationResult = {
  success: true;
  data: NSPSEvent;
} | {
  success: false;
  errors: ValidationError[];
}

