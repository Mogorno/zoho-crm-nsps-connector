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

## Prerequisites

- Node.js 20+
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

- `Bill_Status_PB` (Pick List)
- `Billing_Model_PB` (Pick List)
- `Blocked_PB` (Boolean)
- `Product_Name_PB` (Text)
- `Account_Status_PB` (Pick List)
- `I_Account_PB` (Number)
- `I_PB` (Text) - Unique identifier for PortaBilling accounts

#### SIM_Cards Module (Custom Module)

- `I_SIM_Card` (Number) - Unique identifier for SIM cards
- `IMSI` (Text) - International Mobile Subscriber Identity
- `MSISDN` (Text) - Mobile Station International Subscriber Directory Number
- `Status` (Pick List) - SIM card status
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
      "status": "available"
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

- The system successfully finds or creates a Contact in Zoho CRM using the `I_PB` identifier.
  - If the contact already exists — it is updated.
  - If it does not exist — a new contact is created.
  - The contact’s id is retrieved for further linking.
- The system then finds or creates a SIM_Card record using the `I_SIM_Card` identifier.
  - If the SIM card exists — it is updated and linked to the corresponding contact id.
  - If not — a new SIM card record is created and linked to the same contact.

### SIM/Created

Triggered when a SIM card is added to inventory.

**Processing:**

- The system successfully finds or creates a Contact in Zoho CRM using the `I_PB` identifier.
  - If the contact already exists — it is updated.
  - If it does not exist — a new contact is created.
  - The contact’s id is retrieved for further linking.
- The system then finds or creates a SIM_Card record using the `I_SIM_Card` identifier.
  - If the SIM card exists — it is updated and linked to the corresponding contact id.
  - If not — a new SIM card record is created and linked to the same contact.

### SIM/Deleted

Triggered when a SIM card is removed from inventory.

**Processing:**

- The system successfully finds a Contact by the `I_PB` identifier.
  - If it exists — the contact is updated.
  - If it does not exist — a new contact is created.
- If a SIM_Card was previously linked to this contact (based on `pb_data.sim_info.i_sim_card`),
  the system unlinks the SIM card by setting its `Related_Contact` field to `null`.

### SIM/Replaced

Triggered when a SIM is assigned, removed, or changed for an account.

**Processing:**

- The system successfully finds or creates a Contact by the `I_PB` identifier.
  - If the contact exists — it is updated.
  - If it does not exist — a new contact is created and its id is retrieved.
- The old SIM card (from `pb_data.prev_sim_info`) is correctly processed:
  - If found — it is unlinked from the contact (`Related_Contact` cleared).
  - If not found — a new SIM_Card record is created without linking to any contact.
- The new SIM card (from `pb_data.sim_info`) is correctly processed:
  - If it exists — it is linked to the contact id.
  - If it does not exist — a new SIM_Card record is created and linked to the same contact.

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

More test query examples are in the file: `test-event.json`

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
      "status": "available"
    }
  }
}
```

## Configuration

### Environment Variables

| Variable                 | Description                          | Required | Default                    |
| ------------------------ | ------------------------------------ | -------- | -------------------------- |
| `APP_NAME`               | Application name                     | No       | `zoho-crm-connector`       |
| `LOG_LEVEL`              | Log level (error, warn, info, debug) | No       | `info`                     |
| `PORT`                   | Server port                          | No       | `3000`                     |
| `DEBUG`                  | Enable debug mode                    | No       | `false`                    |
| `API_TOKEN`              | NSPS API token                       | Yes      | -                          |
| `ZOHO_CRM_CLIENT_ID`     | Zoho CRM client ID                   | Yes      | -                          |
| `ZOHO_CRM_CLIENT_SECRET` | Zoho CRM client secret               | Yes      | -                          |
| `ZOHO_CRM_REFRESH_TOKEN` | Zoho CRM refresh token               | Yes      | -                          |
| `ZOHO_CRM_ACCOUNTS_URL`  | Zoho accounts URL                    | No       | `https://www.zohoapis.eu`  |
| `ZOHO_CRM_API_DOMAIN`    | Zoho API domain                      | No       | `https://accounts.zoho.eu` |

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

## Running with Docker

You can run this connector inside Docker. Environment variables will be read from the repository `.env` file (see `.env-example`). The compose file mounts `zohooauth_tokens.txt` and the `logs/` folder so tokens and logs persist on the host.

Prerequisites:

- Docker
- Docker Compose (v1 or v2)
- A valid `.env` file in the project root (copy from `.env-example` and fill values)

Build and start with docker-compose (recommended):

```powershell
# build and run in background
docker-compose up --build -d

# follow logs
docker-compose logs -f

# stop and remove containers
docker-compose down
```

Or build and run with plain docker:

```powershell
# build image
docker build -t zoho-crm-connector .

# run container (loads env from .env, expose port and mount tokens/logs)
docker run --env-file .env -p ${env:PORT:-3000}:${env:PORT:-3000} \
  -v ${PWD}/zohooauth_tokens.txt:/app/zohooauth_tokens.txt:rw \
  -v ${PWD}/logs:/app/logs:rw \
  --name zoho-crm-connector zoho-crm-connector
```

Notes:

- The container runs the built JavaScript in `dist/` using `node dist/server.js`.
- `docker-compose.yml` uses the `env_file: .env` directive so environment variables are supplied from the repository `.env` file. Do NOT commit sensitive values to VCS.
- If you rely on local development `ts-node` behavior, use the `dev` scripts locally rather than in the production image.
