import { verifyZoomSignature, createZoomEncryptedToken } from './credentials.mjs';
import { postMessageWithBlocks, openModal } from './slack.mjs';
import { updateRoomName } from './zoom.mjs';

const SLACK_CHANNEL = null /* channel from tutorial, now deleted: 'C09NFQZC24C';*/

//sample code to handle deleted channel
if (!SLACK_CHANNEL) throw new error('spin up a Slack app amd input the channel above, otherwise this will not work');


export async function handleZoomWebhook(event) {
  // Verify webhook signature
  if (!verifyZoomSignature(event)) {
    console.log('Zoom webhook verification failed');
    return {
      statusCode: 401,
      body: JSON.stringify({ message: 'Unauthorized' }),
    };
  }

  // Parse the body
  const body = JSON.parse(event.body);

  // Handle endpoint URL validation
  if (body.event === 'endpoint.url_validation') {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plainToken: body.payload.plainToken,
        encryptedToken: createZoomEncryptedToken(body.payload.plainToken)
      }),
    };
  }

  // Filter out noisy events (log but don't send to Slack)
  const filteredEvents = [
    'zoomroom.sensor_data',
    'zoomroom.meeting_started',
    'meeting.started'
  ];

  if (filteredEvents.includes(body.event)) {
    console.log(`Zoom: ${body.event} (filtered)`);
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Event filtered' }),
    };
  }

  // Log one-liner for known Zoom events
  console.log(`Zoom: ${body.event}`);

  // Handle Zoom Room alerts with rename button
  if (body.event === 'zoomroom.alert') {
    const alert = body.payload?.object;
    
    await postMessageWithBlocks(
      SLACK_CHANNEL,
      `Zoom Room Alert: ${alert?.room_name}`,
      [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Zoom Room Alert*\n*Room:* ${alert?.room_name}\n*Issue:* ${alert?.issue}`
          }
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Rename Room'
              },
              action_id: 'zoom_alert_rename_room',
              value: JSON.stringify({ 
                source: 'zoom', 
                event: body.event,
                room_id: alert?.id,
                room_name: alert?.room_name,
                issue: alert?.issue
              })
            }
          ]
        }
      ]
    );

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Zoom alert received' }),
    };
  }

  // Handle other Zoom webhook events - post to Slack
  await postMessageWithBlocks(
    SLACK_CHANNEL,
    `Zoom Event: ${body.event}`,
    [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Zoom Event*\n*Type:* ${body.event}\n*Details:* \`\`\`${JSON.stringify(body, null, 2)}\`\`\``
        }
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'Test 1'
            },
            action_id: 'test_1',
            value: JSON.stringify({ source: 'zoom', event: body.event })
          },
          {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'Test 2'
            },
            action_id: 'test_2',
            value: JSON.stringify({ source: 'zoom', event: body.event })
          }
        ]
      }
    ]
  );

  return {
    statusCode: 200,
    body: JSON.stringify({ message: 'Zoom event received' }),
  };
}

export async function handleQSysWebhook(event) {
  const body = JSON.parse(event.body);
  
  // Handle Q-Sys alerts
  if (body.alert) {
    const alert = body.alert;
    console.log(`Q-Sys Alert: ${alert.severity} - ${alert.systemName}`);
    
    await postMessageWithBlocks(
      SLACK_CHANNEL,
      `Q-Sys Alert: ${alert.systemName}`,
      [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Q-Sys Alert*\n*System:* ${alert.systemName}\n*Severity:* ${alert.severity}\n*Message:* ${alert.message}`
          }
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Test 1'
              },
              action_id: 'test_1',
              value: JSON.stringify({ source: 'qsys', type: 'alert', systemName: alert.systemName })
            },
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Test 2'
              },
              action_id: 'test_2',
              value: JSON.stringify({ source: 'qsys', type: 'alert', systemName: alert.systemName })
            }
          ]
        }
      ]
    );
    
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Q-Sys alert received' }),
    };
  }
  
  // Handle Q-Sys button presses
  if (body.action === 'buttonPress') {
    console.log(`Q-Sys Button: ${body.button}`);
    
    await postMessageWithBlocks(
      SLACK_CHANNEL,
      `Q-Sys Button Press: ${body.button}`,
      [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Q-Sys Touch Panel*\n*Button:* ${body.button}\n*Action:* ${body.action}`
          }
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Test 1'
              },
              action_id: 'test_1',
              value: JSON.stringify({ source: 'qsys', type: 'buttonPress', button: body.button })
            },
            {
              type: 'button',
              text: {
                type: 'plain_text',
                text: 'Test 2'
              },
              action_id: 'test_2',
              value: JSON.stringify({ source: 'qsys', type: 'buttonPress', button: body.button })
            }
          ]
        }
      ]
    );
    
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Q-Sys button press received' }),
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ message: 'Q-Sys event received' }),
  };
}

export async function handleSlackInteractivity(event) {
  // Slack sends interactivity payloads as form-encoded with a 'payload' field
  const body = event.body;
  
  // Parse the payload
  let payload;
  if (body.startsWith('payload=')) {
    const payloadString = decodeURIComponent(body.substring(8));
    payload = JSON.parse(payloadString);
  } else {
    payload = JSON.parse(body);
  }
  
  const user = payload.user?.username || payload.user?.name || payload.user?.id;
  
  // Handle modal submission
  if (payload.type === 'view_submission') {
    const values = payload.view?.state?.values;
    const privateMetadata = payload.view?.private_metadata ? JSON.parse(payload.view.private_metadata) : {};
    
    // Handle room rename submission
    if (payload.view?.callback_id === 'zoom_room_rename_modal') {
      const newRoomName = values?.room_name_input?.room_name_action?.value;
      const roomId = privateMetadata?.room_id;
      
      console.log(`Slack: ${user} renaming room ${roomId}`);
      
      try {
        await updateRoomName(roomId, newRoomName);
      } catch (error) {
        console.error('Failed to rename room:', error);
      }
      
      return {
        statusCode: 200,
        body: ''
      };
    }
    
    return {
      statusCode: 200,
      body: ''
    };
  }
  
  // Handle button clicks
  const action = payload.actions?.[0];
  const actionId = action?.action_id;
  const actionValue = action?.value ? JSON.parse(action.value) : null;
  
  // Handle "Rename Room" button for Zoom alerts
  if (actionId === 'zoom_alert_rename_room') {
    await openModal(payload.trigger_id, {
      type: 'modal',
      callback_id: 'zoom_room_rename_modal',
      title: {
        type: 'plain_text',
        text: 'Rename Zoom Room'
      },
      submit: {
        type: 'plain_text',
        text: 'Rename'
      },
      close: {
        type: 'plain_text',
        text: 'Cancel'
      },
      private_metadata: JSON.stringify(actionValue),
      blocks: [
        {
          type: 'input',
          block_id: 'room_name_input',
          element: {
            type: 'plain_text_input',
            action_id: 'room_name_action',
            placeholder: {
              type: 'plain_text',
              text: 'Enter new room name...'
            },
            initial_value: actionValue?.room_name || ''
          },
          label: {
            type: 'plain_text',
            text: 'New Room Name'
          }
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `Current name: *${actionValue?.room_name}*`
            }
          ]
        }
      ]
    });
    
    return {
      statusCode: 200,
      body: ''
    };
  }
  
  // Handle other button clicks
  console.log(`Slack Button: ${user} clicked ${actionId} (${actionValue?.source}/${actionValue?.event || actionValue?.type})`);

  return {
    statusCode: 200,
    body: ''
  };
}

// Add more service handlers here as needed
// export async function handleMicrosoftWebhook(event) { ... }

