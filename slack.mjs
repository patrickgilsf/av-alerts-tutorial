import { WebClient } from '@slack/web-api';
import { SLACK_TOKEN } from './credentials.mjs';

const slack = new WebClient(SLACK_TOKEN);

export async function postMessage(channel, text, options = {}) {
  try {
    const result = await slack.chat.postMessage({
      channel,
      text,
      ...options
    });
    
    return result;
  } catch (error) {
    console.error('Slack postMessage error:', error);
    throw error;
  }
}

export async function postMessageWithBlocks(channel, text, blocks) {
  try {
    const result = await slack.chat.postMessage({
      channel,
      text,
      blocks
    });
    
    return result;
  } catch (error) {
    console.error('Slack postMessage error:', error);
    throw error;
  }
}

export async function openModal(triggerId, view) {
  try {
    const result = await slack.views.open({
      trigger_id: triggerId,
      view
    });
    
    return result;
  } catch (error) {
    console.error('Slack openModal error:', error);
    throw error;
  }
}

