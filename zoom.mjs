import axios from 'axios';
import { ZOOM_REST_TOKEN } from './credentials.mjs';

const ZOOM_API_BASE = 'https://api.zoom.us/v2';
const ZOOM_OAUTH_BASE = 'https://zoom.us/oauth/token';
const ZOOM_ACCOUNT_ID = process.env.ZOOM_ACCOUNT_ID;
const ZOOM_CLIENT_ID = process.env.ZOOM_CLIENT_ID;

let cachedAccessToken = null;
let tokenExpiry = null;

async function getAccessToken() {
  // Return cached token if still valid
  if (cachedAccessToken && tokenExpiry && Date.now() < tokenExpiry) {
    return cachedAccessToken;
  }

  try {
    // Create Basic Auth header with Client ID and Secret
    const credentials = Buffer.from(`${ZOOM_CLIENT_ID}:${ZOOM_REST_TOKEN}`).toString('base64');
    
    const response = await axios.post(
      ZOOM_OAUTH_BASE,
      new URLSearchParams({
        grant_type: 'account_credentials',
        account_id: ZOOM_ACCOUNT_ID
      }),
      {
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    cachedAccessToken = response.data.access_token;
    // Set expiry to 5 minutes before actual expiry for safety
    tokenExpiry = Date.now() + ((response.data.expires_in - 300) * 1000);
    
    return cachedAccessToken;
  } catch (error) {
    console.error('Zoom OAuth error:', error.response?.data || error.message);
    throw error;
  }
}

export async function request(method, endpoint, data = null) {
  try {
    const accessToken = await getAccessToken();
    
    const config = {
      method,
      url: `${ZOOM_API_BASE}${endpoint}`,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    };

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    return response.data;
  } catch (error) {
    console.error('Zoom API error:', error.response?.data || error.message);
    throw error;
  }
}

export async function updateRoomName(roomId, newName) {
  try {
    const result = await request('PATCH', `/rooms/${roomId}`, {
      basic: {
        name: newName
      }
    });
    
    console.log(`Zoom Room renamed: ${roomId} -> "${newName}"`);
    return result;
  } catch (error) {
    console.error('Failed to rename Zoom Room:', error.response?.data || error.message);
    throw error;
  }
}

export async function getRoom(roomId) {
  try {
    const result = await request('GET', `/rooms/${roomId}`);
    return result;
  } catch (error) {
    console.error('Failed to get room:', error);
    throw error;
  }
}

