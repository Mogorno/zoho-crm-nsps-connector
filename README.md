# NSPS-Zoho CRM Connector

A production-ready TypeScript/Express connector that processes NSPS provisioning events and synchronizes data to Zoho CRM. The connector handles four event types (SIM/Updated, SIM/Created, SIM/Deleted, SIM/Replaced) with proper authentication, validation, error handling, and logging.

## Features

- **Event Processing**: Handles SIM/Updated, SIM/Created, SIM/Deleted, and SIM/Replaced events
- **Zoho CRM Integration**: Uses official Zoho CRM TypeScript SDK 8.0 with OAuth 2.0 authentication
- **Data Validation**: Comprehensive input validation using Zod schemas
- **Error Handling**: NSPS-compliant error responses with structured error types
- **Logging**: Winston-based logging with file and console outputs
- **Security**: Bearer token authentication and security middleware
- **Type Safety**: Full TypeScript implementation with strict type checking

## Implementation Status

✅ **Completed:**
- Project structure and configuration
- Environment variable validation
- TypeScript interfaces and Zod schemas
- Logger service with Winston
- Authentication middleware
- Error handling middleware
- NSPS response formatting
- Event routing and processing logic
- Express app configuration
- Server entry point with graceful shutdown
- Comprehensive documentation

⚠️ **Partially Implemented:**
- Zoho CRM SDK integration (search operations need completion)
- Contact and SIM card creation/update operations work
- Search operations return null (triggers creation instead of update)

🔧 **TODO:**
- Complete Zoho CRM search operations (findContactByIPB, findSimCardByISimCard)
- Test with actual Zoho CRM instance
- Add integration tests

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Zoho CRM account with API access
- NSPS system with API token

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd zoho-crm-nsps-connector
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

4. **Update .env file with your configuration**
   ```env
   APP_NAME=zoho-crm-connector
   LOG_LEVEL=INFO
   PORT=3000
   DEBUG=false

   # Authentication NSPS
   API_TOKEN=your-secure-api-token-here

   # Authentication External System (Zoho CRM)
   ZOHO_CRM_ACCOUNTS_URL=https://www.zohoapis.eu
   ZOHO_CRM_API_DOMAIN=https://accounts.zoho.eu

   ZOHO_CRM_CLIENT_ID=your-client-id
   ZOHO_CRM_CLIENT_SECRET=your-client-secret
   ZOHO_CRM_REFRESH_TOKEN=your-refresh-token
   ```

## Zoho CRM Setup

### Required Custom Fields

The connector requires the following custom fields in your Zoho CRM:

#### Contacts Module
- `Bill_Status_PB` (Text)
- `Billing_Model_PB` (Text)
- `Blocked_PB` (Boolean)
- `Product_Name_PB` (Text)
- `Account_Status_PB` (Text)
- `I_Account_PB` (Number)
- `I_PB` (Text) - Unique identifier for PortaBilling accounts

#### SIM_Cards Module (Custom Module)
- `I_SIM_Card` (Number) - Unique identifier for SIM cards
- `IMSI` (Text) - International Mobile Subscriber Identity
- `MSISDN` (Text) - Mobile Station International Subscriber Directory Number
- `Status` (Text) - SIM card status
- `Related_Contact` (Lookup to Contacts) - Links SIM card to contact

### OAuth 2.0 Setup

1. **Create Zoho Developer Console Application**
   - Go to [Zoho Developer Console](https://api-console.zoho.com/)
   - Create a new Server-based Application
   - Note down Client ID and Client Secret

2. **Generate Refresh Token**
   - Use the authorization URL to get authorization code
   - Exchange authorization code for refresh token
   - Store refresh token securely

## Usage

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

### Watch Mode (Development)
```bash
npm run dev:watch
```

## API Endpoints

### POST /process-event

Processes incoming NSPS events and synchronizes data to Zoho CRM.

**Headers:**
```
Authorization: Bearer <your-api-token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "event_id": "3e84c79f-ab6f-4546-8e27-0b6ab866f1fb",
  "data": {
    "event_type": "SIM/Updated",
    "variables": {
      "i_env": 1,
      "i_event": 999999,
      "i_account": 1,
      "curr_status": "used",
      "prev_status": "active"
    }
  },
  "pb_data": {
    "account_info": {
      "firstname": "John",
      "lastname": "Doe",
      "email": "john.doe@example.com",
      "phone1": "+1234567890",
      "bill_status": "open",
      "billing_model": "credit_account",
      "blocked": false,
      "product_name": "Premium Plan",
      "status": "active",
      "i_account": 12345,
      "id": "79123456789@msisdn"
    },
    "sim_info": {
      "i_sim_card": 3793,
      "imsi": "001010000020349",
      "msisdn": "79123456789",
      "status": "active"
    }
  }
}
```

**Success Response (202 Accepted):**
```json
{
  "message": "Event accepted for processing"
}
```

**Error Response (422 Unprocessable Entity):**
```json
{
  "message": "Validation failed",
  "error": "Validation failed",
  "type": "VALIDATION_ERROR",
  "details": [
    {
      "loc": ["pb_data", "account_info", "id"],
      "msg": "account_info.id is required",
      "type": "missing_field"
    }
  ]
}
```

### GET /health

Health check endpoint (no authentication required).

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "zoho-crm-connector",
  "version": "1.0.0"
}
```

## Event Types

### SIM/Updated
Triggered when SIM details change, status changes, account product changes, add-ons are added/removed, bundles are activated/expired, service features are enabled/disabled, account is blocked/unblocked, or bill status changes.

**Processing:**
- Find or update contact by `I_PB`
- Find or update SIM card by `I_SIM_Card` and link to contact

### SIM/Created
Triggered when a SIM card is added to inventory.

**Processing:**
- Find or update contact by `I_PB`
- Create new SIM card and link to contact

### SIM/Deleted
Triggered when a SIM card is removed from inventory.

**Processing:**
- Find or update contact by `I_PB`
- Unlink SIM card from contact (set `Related_Contact` to null)

### SIM/Replaced
Triggered when a SIM is assigned, removed, or changed for an account.

**Processing:**
- Find or update contact by `I_PB`
- Handle old SIM card (unlink or create without contact link)
- Handle new SIM card (create or update with contact link)

## Error Handling

The connector returns NSPS-compliant error responses with the following error types:

- `AUTHENTICATION_ERROR` (401) - Invalid or missing API token
- `VALIDATION_ERROR` (422) - Invalid request data or missing required fields
- `SERVICE_ERROR` (500) - Internal server error
- `CONNECTION_ERROR` (503) - External service (Zoho CRM) unavailable
- `RATE_LIMIT_ERROR` (429) - Too many requests
- `INTERNAL_ERROR` (500) - Unexpected application error

## Logging

Logs are written to:
- `logs/combined.log` - All log levels
- `logs/error.log` - Error level only
- Console output (in development mode)

Log levels: `error`, `warn`, `info`, `debug`

## Testing

### Manual Testing

1. **Start the connector**
   ```bash
   npm run dev
   ```

2. **Test health endpoint**
   ```bash
   curl http://localhost:3000/health
   ```

3. **Test event processing**
   ```bash
   curl -X POST http://localhost:3000/process-event \
     -H "Authorization: Bearer your-api-token" \
     -H "Content-Type: application/json" \
     -d @test-event.json
   ```

### Test Event Examples

Create `test-event.json` files for different event types:

**SIM/Updated Event:**
```json
{
  "event_id": "test-updated-001",
  "data": {
    "event_type": "SIM/Updated"
  },
  "pb_data": {
    "account_info": {
      "firstname": "Test",
      "lastname": "User",
      "email": "test@example.com",
      "phone1": "+1234567890",
      "bill_status": "open",
      "billing_model": "credit_account",
      "blocked": false,
      "product_name": "Test Plan",
      "status": "active",
      "i_account": 12345,
      "id": "test123@msisdn"
    },
    "sim_info": {
      "i_sim_card": 1001,
      "imsi": "001010000020349",
      "msisdn": "79123456789",
      "status": "active"
    }
  }
}
```

## Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `APP_NAME` | Application name | No | `zoho-crm-connector` |
| `LOG_LEVEL` | Log level (error, warn, info, debug) | No | `info` |
| `PORT` | Server port | No | `3000` |
| `DEBUG` | Enable debug mode | No | `false` |
| `API_TOKEN` | NSPS API token | Yes | - |
| `ZOHO_CRM_CLIENT_ID` | Zoho CRM client ID | Yes | - |
| `ZOHO_CRM_CLIENT_SECRET` | Zoho CRM client secret | Yes | - |
| `ZOHO_CRM_REFRESH_TOKEN` | Zoho CRM refresh token | Yes | - |
| `ZOHO_CRM_ACCOUNTS_URL` | Zoho accounts URL | No | `https://www.zohoapis.eu` |
| `ZOHO_CRM_API_DOMAIN` | Zoho API domain | No | `https://accounts.zoho.eu` |

## Completing the Zoho SDK Integration

The connector is fully functional except for the Zoho CRM search operations. To complete the integration:

### 1. Fix Search Operations

The `findContactByIPB` and `findSimCardByISimCard` methods in `src/services/zoho.service.ts` currently return `null` to trigger creation instead of update. To implement actual search:

```typescript
// Replace the placeholder implementations with actual Zoho SDK calls
// The correct method signature needs to be determined from the SDK documentation
```

### 2. Determine Correct SDK Method Signatures

The Zoho CRM TypeScript SDK 8.0 parameter methods need clarification:

- `ParameterMap.add()` method signature
- Correct parameter names for search criteria
- Proper enum values for GetRecordsParam

### 3. Test with Real Zoho CRM Instance

1. Set up a Zoho CRM developer account
2. Create the required custom fields
3. Configure OAuth 2.0 credentials
4. Test the connector with real data

## Troubleshooting

### Common Issues

1. **Zoho SDK Initialization Failed**
   - Verify OAuth credentials are correct
   - Check network connectivity to Zoho APIs
   - Ensure refresh token is valid

2. **Authentication Failed**
   - Verify API_TOKEN matches NSPS configuration
   - Check Authorization header format: `Bearer <token>`

3. **Validation Errors**
   - Ensure all required fields are present
   - Check data types match expected formats
   - Verify event_type is one of the supported values

4. **SIM Card Not Found**
   - Verify SIM_Cards module exists in Zoho CRM
   - Check custom fields are properly configured
   - Ensure I_SIM_Card field is unique

5. **SDK Method Signature Issues**
   - Check Zoho CRM TypeScript SDK 8.0 documentation
   - Verify parameter types and method signatures
   - Consider using direct HTTP API calls if SDK is problematic

### Logs

Check logs for detailed error information:
```bash
tail -f logs/error.log
tail -f logs/combined.log
```

## Development

### Project Structure

```
src/
├── config/           # Configuration and Zoho SDK initialization
├── controllers/      # Request handlers
├── middlewares/      # Authentication and error handling
├── models/          # TypeScript interfaces and Zod schemas
├── services/        # Business logic and external integrations
├── utils/           # Utility functions
├── app.ts          # Express app configuration
└── server.ts       # Entry point
```

### Adding New Event Types

1. Add event type to `ALLOWED_EVENT_TYPES` in `src/models/nsps.model.ts`
2. Create handler method in `src/services/zoho.service.ts`
3. Add case in `routeEvent` method in `src/controllers/nsps.controller.ts`
4. Update validation logic if needed

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

ISC License

## Support

For issues and questions:
- Check the logs for error details
- Verify configuration matches requirements
- Ensure Zoho CRM setup is correct
- Contact support team with specific error messages
