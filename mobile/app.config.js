const appJson = require('./app.json');

module.exports = () => ({
  ...appJson.expo,
  extra: {
    ...appJson.expo.extra,
    backendUrl: process.env.EXPO_PUBLIC_BACKEND_URL || 'https://raksha-api-v2.onrender.com',
    apiKey: process.env.EXPO_PUBLIC_API_KEY || '',
    smsNumber: process.env.EXPO_PUBLIC_SMS_NUMBER || '',
    mapStyleUrl: process.env.EXPO_PUBLIC_MAP_STYLE_URL || 'https://demotiles.maplibre.org/style.json',
  },
});
