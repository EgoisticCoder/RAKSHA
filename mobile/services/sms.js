import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';

// SMS number for emergency fallback - backend uses Twilio to receive and process
const SMS_NUMBER =
  process.env.EXPO_PUBLIC_SMS_NUMBER ||
  Constants.expoConfig?.extra?.smsNumber ||
  '';

export function buildSMSPayload({ lat, lng, phone, severity = 3, condition = '' }) {
  return `SOS|${lat}|${lng}|${severity}|${condition}|${phone || ''}`;
}

export async function sendSMS({ lat, lng, phone, severity = 3, condition = '' }) {
  if (!SMS_NUMBER) {
    console.warn('Emergency SMS number not configured');
    return { success: false, reason: 'no_sms_number' };
  }

  const body = buildSMSPayload({ lat, lng, phone, severity, condition });
  const url = Platform.select({
    ios: `sms:${SMS_NUMBER}&body=${encodeURIComponent(body)}`,
    android: `sms:${SMS_NUMBER}?body=${encodeURIComponent(body)}`,
    default: `sms:${SMS_NUMBER}?body=${encodeURIComponent(body)}`,
  });

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      return { success: false, reason: 'cannot_open_sms' };
    }
    await Linking.openURL(url);
    return { success: true };
  } catch (err) {
    console.error('sendSMS error:', err);
    return { success: false, reason: err.message };
  }
}

export { SMS_NUMBER };
