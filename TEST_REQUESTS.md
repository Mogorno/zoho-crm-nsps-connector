# Test requests and expected responses

This file contains example requests you can use to exercise the application HTTP endpoints and the expected responses. Placeholders like `<API_TOKEN>` or `<PORT>` should be replaced with actual values from your environment.

Notes:
- The server exposes two main endpoints used in this connector:
  - GET /health — public health check
  - POST /process-event — NSPS event intake (requires `Authorization: Bearer <API_TOKEN>`)
- The `/process-event` endpoint validates the incoming JSON against Zod schemas. Invalid payloads will produce a 422 response with validation details.
- Auth token is validated against the `API_TOKEN` environment variable (see `src/config/index.ts`).

Contents
- Health check
- Process-event: common headers
- Example: SIM/Created (happy path)
- Example: SIM/Updated (happy path)
- Example: SIM/Deleted (happy path)
- Example: SIM/Replaced (happy path)
- Example: validation error (missing fields)
- Example: authentication error

## 1) Health check

Request

GET http://localhost:<PORT>/health

Expected response (200)

{
  "status": "healthy",
  "timestamp": "<ISO timestamp>",
  "service": "zoho-crm-connector",
  "version": "<package version>"
}

## 2) Common headers for /process-event

- Content-Type: application/json
- Authorization: Bearer <API_TOKEN>

Example PowerShell (Invoke-RestMethod)

```
$headers = @{ Authorization = "Bearer <API_TOKEN>" }
Invoke-RestMethod -Uri "http://localhost:<PORT>/process-event" -Method Post -Headers $headers -Body (ConvertTo-Json $body -Depth 10) -ContentType 'application/json'
```

## 3) Example: SIM/Created (happy path)

Request body

{
  "event_id": "evt-1234",
  "data": {
    "event_type": "SIM/Created",
    "variables": {}
  },
  "pb_data": {
    "account_info": {
      "id": "pb-1001",
      "i_account": 5001,
      "firstname": "Alice",
      "lastname": "Example",
      "email": "alice@example.com",
      "phone1": "+441234567890"
    },
    "sim_info": {
      "i_sim_card": 90001,
      "imsi": "123456789012345",
      "msisdn": "447700900123",
      "status": "active"
    }
  }
}

Expected response (202 Accepted)

{
  "message": "Event accepted for processing"
}

Notes: The server will accept and enqueue processing; the Zoho operations are performed asynchronously inside the handler and may log to `logs/`.

## 4) Example: SIM/Updated (happy path)

Request body (similar to SIM/Created)

{
  "event_id": "evt-2345",
  "data": { "event_type": "SIM/Updated" },
  "pb_data": {
    "account_info": { "id": "pb-1001", "i_account": 5001, "firstname": "Alice" },
    "sim_info": { "i_sim_card": 90001, "imsi": "123456789012345", "msisdn": "447700900123" }
  }
}

Expected response (202)

{
  "message": "Event accepted for processing"
}

## 5) Example: SIM/Deleted (happy path)

Request body

{
  "event_id": "evt-3456",
  "data": { "event_type": "SIM/Deleted" },
  "pb_data": {
    "account_info": { "id": "pb-1001", "i_account": 5001 },
    "sim_info": { "i_sim_card": 90001 }
  }
}

Expected response (202)

{
  "message": "Event accepted for processing"
}

## 6) Example: SIM/Replaced (happy path)

Request body

{
  "event_id": "evt-4567",
  "data": { "event_type": "SIM/Replaced" },
  "pb_data": {
    "account_info": { "id": "pb-1001", "i_account": 5001 },
    "sim_info": { "i_sim_card": 90002, "imsi": "234567890123456", "msisdn": "447700900124" },
    "prev_sim_info": { "i_sim_card": 90001, "imsi": "123456789012345", "msisdn": "447700900123" }
  }
}

Expected response (202)

{
  "message": "Event accepted for processing"
}

## 7) Example: validation error (missing fields)

If required fields are missing the response will be 422 with details in `details`.

Request body (missing pb_data.account_info)

{
  "event_id": "evt-9999",
  "data": { "event_type": "SIM/Created" },
  "pb_data": { }
}

Expected response (422 Unprocessable Entity)

{
  "message": "Validation failed",
  "error": "Validation failed",
  "type": "VALIDATION_ERROR",
  "details": [
    { "loc": ["pb_data","account_info"], "msg": "account_info is required", "type": "missing_field" },
    { "loc": ["pb_data","account_info","id"], "msg": "account_info.id is required", "type": "missing_field" },
    { "loc": ["pb_data","account_info","i_account"], "msg": "account_info.i_account is required", "type": "missing_field" }
  ]
}

The actual `details` array will reflect the Zod validation errors and custom required-field checks from `src/utils/validator.ts`.

## 8) Example: authentication error

If the Authorization header is missing or invalid the server will respond with 401.

Response body (401)

{
  "message": "Authentication failed",
  "error": "Invalid API token",
  "type": "AUTHENTICATION_ERROR"
}

If the header is missing or malformed the `error` field will describe the problem (e.g. "Missing Authorization header", "Invalid Authorization header format", "Empty token").

---

If you want, I can also add a small PowerShell script (or a Node.js test harness) that sends these sample requests automatically against your running server. Tell me which you prefer and I'll add it.
