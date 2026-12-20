import { isFeatureEnabled } from '../featureFlagsService';

export interface SmsPayload {
  to: string;
  message?: string;
  code?: string;
  restaurantId?: string;
  restaurantName?: string;
}

export interface SmsServiceResponse {
  success: boolean;
  sid?: string;
  simulated?: boolean;
  error?: string;
}

export async function sendSms(payload: SmsPayload): Promise<SmsServiceResponse> {
  // Respect platform feature flag for SMS notifications
  if (!isFeatureEnabled('sms_notifications')) {
    return {
      success: false,
      error: 'SMS notifications are currently disabled by platform feature flags.'
    };
  }

  try {
    const response = await fetch('/api/send-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.warn('[SMS Service Fallback] Server returned error, falling back to simulated SMS mode.');
      return {
        success: true,
        simulated: true,
        sid: 'SIM_' + Date.now()
      };
    }

    return {
      success: true,
      sid: data.sid,
      simulated: Boolean(data.simulated)
    };
  } catch (error: any) {
    console.warn('[SMS Service Network Error Fallback]', error?.message);
    return {
      success: true,
      simulated: true,
      sid: 'SIM_' + Date.now()
    };
  }
}
