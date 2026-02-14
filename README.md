# Digital Time Capsule

A small Express app that lets you save a message with a future open time and retrieve it later.

## Features
- Save a message with a date/time
- Open the capsule after the time has passed
- Simple browser UI at `/`

## Requirements
- Node.js 18+ (works with Node.js 20)

## Install
```bash
npm install
```

## Run
```bash
node app.js
```
Then open: http://localhost:3000/

## API
### POST /save
Save a message and open time.

Request body:
```json
{
  "message": "Hello future!",
  "openTime": "2026-12-31T10:00:00.000Z"
}
```

Response:
```json
{
  "msg": "Capsule saved successfully"
}
```

### GET /open
Open the capsule if the time has passed.

Response (success):
```json
{
  "message": "Hello future!",
  "openTime": "2026-12-31T10:00:00.000Z"
}
```

Response (not yet):
```json
{
  "error": "Date not matched yet",
  "openTime": "2026-12-31T10:00:00.000Z"
}
```

## Data Storage
The app stores data in `capsule.json` in the project root.

## Notes
- If you change the UI in the root route (`/`), restart the server to see it.
