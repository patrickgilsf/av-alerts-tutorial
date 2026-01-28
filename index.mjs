import { handleZoomWebhook, handleQSysWebhook, handleSlackInteractivity } from './handlers.mjs';

function identifyWebhookSource(event) {
  const userAgent = event.headers['user-agent'] || '';
  const headers = event.headers;
  const contentType = headers['content-type'] || '';

  // Identify Zoom webhooks
  if (userAgent.includes('Zoom Marketplace') || headers['x-zm-signature']) {
    return 'zoom';
  }

  // Identify Slack interactivity (button clicks, etc.)
  if (contentType.includes('application/x-www-form-urlencoded') && event.body?.startsWith('payload=')) {
    return 'slack';
  }

  // Identify Q-Sys webhooks (alerts have x-qsc headers, button presses may not)
  if (headers['x-qsc-hook-uuid'] || headers['x-qsc-attempt']) {
    return 'qsys';
  }

  // Check body for Q-Sys button press pattern
  if (event.body) {
    try {
      const body = JSON.parse(event.body);
      if (body.action === 'buttonPress' && body.button) {
        return 'qsys';
      }
    } catch (e) {
      // Not valid JSON, continue
    }
  }

  // Add more service identification here
  // if (headers['x-ms-signature']) return 'microsoft';

  return 'unknown';
}

export const handler = async (event) => {
  // Decode base64 body if needed
  if (event.isBase64Encoded && event.body) {
    event.body = Buffer.from(event.body, 'base64').toString('utf-8');
  }

  const source = identifyWebhookSource(event);

  try {
    // Route to appropriate handler
    switch (source) {
      case 'zoom':
        return await handleZoomWebhook(event);

      case 'qsys':
        return await handleQSysWebhook(event);

      case 'slack':
        return await handleSlackInteractivity(event);
      
      case 'unknown':
      default:
        console.log('Unknown webhook received');
        console.log('Headers:', JSON.stringify(event.headers, null, 2));
        console.log('Body:', event.body);
        
        return {
          statusCode: 200,
          body: JSON.stringify({ message: 'Webhook logged for analysis' }),
        };
    }
  } catch (error) {
    console.error('Error processing webhook:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
