import * as ZOHOCRMSDK from '@zohocrm/typescript-sdk-8.0';
import { z } from 'zod';
import path from 'path';
import { config as dotenvConfig } from 'dotenv';

// Load environment variables
dotenvConfig();

// Environment validation schema
const envSchema = z.object({
  APP_NAME: z.string().default('zoho-crm-connector'),
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().min(1).max(65535).default(3000),
  
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  DEBUG: z.coerce.boolean().default(false),
  
  // NSPS Authentication
  API_TOKEN: z.string().min(1, 'API_TOKEN is required'),
  
  // Zoho CRM Configuration
  ZOHO_CRM_ACCOUNTS_URL: z.string().url().default('https://www.zohoapis.eu'),
  ZOHO_CRM_API_DOMAIN: z.string().url().default('https://accounts.zoho.eu'),
  ZOHO_CRM_CLIENT_ID: z.string().min(1, 'ZOHO_CRM_CLIENT_ID is required'),
  ZOHO_CRM_CLIENT_SECRET: z.string().min(1, 'ZOHO_CRM_CLIENT_SECRET is required'),
  ZOHO_CRM_REFRESH_TOKEN: z.string().min(1, 'ZOHO_CRM_REFRESH_TOKEN is required'),
});

// Parse and validate environment variables
const parseResult = envSchema.safeParse(process.env);

if (!parseResult.success) {
  console.error('Environment validation failed:');
  console.error(parseResult.error.format());
  process.exit(1);
}

export const config = parseResult.data;

// Zoho CRM SDK initialization
let zohoSDKInitialized = false;

export async function initializeZohoSDK(): Promise<void> {
  if (zohoSDKInitialized) {
    return;
  }

  try {
    // Configure logger
    const logger: ZOHOCRMSDK.Logger = new ZOHOCRMSDK.LogBuilder()
      .level(ZOHOCRMSDK.Levels.INFO)
      .filePath(path.join(process.cwd(), 'logs', 'zoho-sdk.log'))
      .build();

    // Set environment to EU data center
    const environment: ZOHOCRMSDK.Environment = ZOHOCRMSDK.EUDataCenter.PRODUCTION();

    // Configure OAuth token
    const token: ZOHOCRMSDK.OAuthToken = new ZOHOCRMSDK.OAuthBuilder()
      .clientId(config.ZOHO_CRM_CLIENT_ID)
      .clientSecret(config.ZOHO_CRM_CLIENT_SECRET)
      .refreshToken(config.ZOHO_CRM_REFRESH_TOKEN)
      .redirectURL('https://www.zoho.com')
      .build();

    // Configure token storage (FileStore)
    const tokenStore: ZOHOCRMSDK.FileStore = new ZOHOCRMSDK.FileStore(
      path.join(process.cwd(), 'zohooauth_tokens.txt')
    );

    // Configure SDK options
    const sdkConfig: ZOHOCRMSDK.SDKConfig = new ZOHOCRMSDK.SDKConfigBuilder()
      .pickListValidation(false)
      .autoRefreshFields(true)
      .build();

    // Set resource path
    const resourcePath: string = path.join(process.cwd(), 'resources');

    // Initialize SDK
    await (await new ZOHOCRMSDK.InitializeBuilder())
      .environment(environment)
      .token(token)
      .store(tokenStore)
      .SDKConfig(sdkConfig)
      .resourcePath(resourcePath)
      .logger(logger)
      .initialize();

    zohoSDKInitialized = true;
    console.log('Zoho CRM SDK initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Zoho CRM SDK:', error);
    throw error;
  }
}

// Export Zoho SDK for use in other modules
export { ZOHOCRMSDK };
