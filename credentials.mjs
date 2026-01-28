import { KMSClient, DecryptCommand } from "@aws-sdk/client-kms";
import crypto from 'crypto';

const client = new KMSClient({ region: 'us-west-2' });

async function decryptEnvVar(name) {
  try {
    const encrypted = process.env[name];
    const req = {
      CiphertextBlob: Buffer.from(encrypted, 'base64'),
      EncryptionContext: { LambdaFunctionName: process.env.AWS_LAMBDA_FUNCTION_NAME },
    };
    const command = new DecryptCommand(req);
    const response = await client.send(command);
    const decrypted = new TextDecoder().decode(response.Plaintext);

    process.env[name] = decrypted;
    return decrypted;
  } catch (err) {
    console.log('Decrypt error:', err);
    throw err;
  }
}

const ZOOM_WEBHOOK_SECRET_TOKEN = await decryptEnvVar("ZOOM_TOKEN");
export const SLACK_TOKEN = await decryptEnvVar("SLACK_TOKEN");
export const ZOOM_REST_TOKEN = await decryptEnvVar("ZOOM_REST_TOKEN");

export function verifyZoomSignature(event) {
  const message = `v0:${event.headers['x-zm-request-timestamp']}:${event.body}`;
  const hashForVerify = crypto.createHmac('sha256', ZOOM_WEBHOOK_SECRET_TOKEN).update(message).digest('hex');
  const signature = `v0=${hashForVerify}`;

  return event.headers['x-zm-signature'] === signature;
}

export function createZoomEncryptedToken(plainToken) {
  return crypto.createHmac('sha256', ZOOM_WEBHOOK_SECRET_TOKEN)
    .update(plainToken)
    .digest('hex');
}

