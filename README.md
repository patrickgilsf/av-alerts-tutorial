# AV Alerts Tutorial

An AWS Lambda function that receives webhooks from AV/collaboration platforms (Zoom, Q-Sys) and forwards alerts to Slack with interactive buttons.

## Overview

This project demonstrates how to build a unified webhook handler that:

- **Receives webhooks** from Zoom Rooms and Q-Sys systems
- **Posts alerts to Slack** with interactive message blocks
- **Handles Slack interactivity** (button clicks, modal submissions)
- **Integrates with Zoom API** to perform actions like renaming rooms

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Zoom Rooms │────▶│             │────▶│    Slack    │
└─────────────┘     │   AWS       │     └─────────────┘
                    │   Lambda    │            │
┌─────────────┐     │             │◀───────────┘
│    Q-Sys    │────▶│             │     (button clicks)
└─────────────┘     └─────────────┘
```

## Features

- **Webhook signature verification** for Zoom webhooks
- **Automatic source detection** - identifies incoming webhooks by headers/payload
- **KMS encryption** for sensitive credentials
- **Interactive Slack messages** with action buttons
- **Slack modals** for user input (e.g., renaming a Zoom Room)

## File Structure

| File | Description |
|------|-------------|
| `index.mjs` | Lambda entry point, routes webhooks by source |
| `handlers.mjs` | Webhook handlers for Zoom, Q-Sys, and Slack interactivity |
| `credentials.mjs` | KMS decryption and Zoom signature verification |
| `slack.mjs` | Slack Web API wrapper functions |
| `zoom.mjs` | Zoom REST API client with OAuth token caching |

## Prerequisites

- AWS account with Lambda access
- AWS KMS key for encrypting secrets
- Zoom Server-to-Server OAuth app
- Slack app with Bot Token and Interactivity enabled

## Environment Variables

Set these as encrypted environment variables in your Lambda function:

| Variable | Description |
|----------|-------------|
| `ZOOM_TOKEN` | Zoom webhook secret token (encrypted) |
| `ZOOM_REST_TOKEN` | Zoom OAuth client secret (encrypted) |
| `ZOOM_ACCOUNT_ID` | Zoom account ID for Server-to-Server OAuth |
| `ZOOM_CLIENT_ID` | Zoom OAuth client ID |
| `SLACK_TOKEN` | Slack Bot User OAuth Token (encrypted) |

## Setup

1. **Create a Slack App**
   - Create a new Slack app at https://api.slack.com/apps
   - Enable Bot Token Scopes: `chat:write`, `commands`
   - Enable Interactivity and set the Request URL to your Lambda function URL
   - Install to your workspace

2. **Create a Zoom Server-to-Server OAuth App**
   - Create at https://marketplace.zoom.us/
   - Add required scopes for Zoom Rooms
   - Note the Account ID, Client ID, and Client Secret

3. **Configure AWS Lambda**
   - Create a Lambda function with Node.js 20.x runtime
   - Add a Function URL with no auth (webhooks will verify their own signatures)
   - Create a KMS key and encrypt your secrets
   - Set environment variables with encrypted values

4. **Update the Code**
   - Set `SLACK_CHANNEL` in `handlers.mjs` to your Slack channel ID

5. **Deploy**
   ```bash
   npm install
   npm run deploy
   ```

## Deployment Commands

```bash
# Deploy to Lambda
npm run deploy

# View logs
npm run logs

# Invoke function manually
npm run invoke

# Get function configuration
npm run get-config
```

## Webhook Sources

The Lambda automatically identifies webhook sources by examining headers:

- **Zoom**: `user-agent: Zoom Marketplace` or `x-zm-signature` header
- **Q-Sys**: `x-qsc-hook-uuid` header or `buttonPress` action in body
- **Slack**: `application/x-www-form-urlencoded` content type with `payload=` body

## Tutorial

This code accompanies a YouTube tutorial. Watch the video for a complete walkthrough of:

- Setting up the AWS Lambda function
- Configuring Zoom and Slack integrations
- Understanding the webhook flow
- Adding interactive Slack components

## License

ISC
