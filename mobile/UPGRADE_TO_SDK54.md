# 🚀 Upgrade to Expo SDK 54 for Phone Testing

## ✅ Changes Made

Updated `package.json` to use **Expo SDK 54.0.0** (latest stable)
- Compatible with React Native 0.76.7
- All dependencies updated to SDK 54 compatible versions

---

## 📱 How to Run on Your Phone

### Step 1: Clean Install
```bash
cd /home/abhi/Workspace/RAKSHA_Hackhazards/raksha/mobile

# Remove old dependencies
rm -rf node_modules package-lock.json

# Install fresh with SDK 54
npm install
```

### Step 2: Start Development Server
```bash
npm start
```

### Step 3: Install Expo Go on Your Phone

**Android:**
- Download "Expo Go" from Google Play Store
- Or direct link: https://play.google.com/store/apps/details?id=host.exp.exponent

**iOS:**
- Download "Expo Go" from App Store
- Or direct link: https://apps.apple.com/app/expo-go/id982107779

### Step 4: Connect to Development Server

#### Option A: Scan QR Code (Recommended)
1. After `npm start`, a QR code appears in terminal
2. Open Expo Go app on your phone
3. Tap "Scan QR Code"
4. Point camera at QR code in terminal

#### Option B: Enter URL Manually
1. Make sure phone and computer are on **same WiFi**
2. Note the IP address shown in terminal (e.g., `exp://192.168.1.100:8081`)
3. Open Expo Go app
4. Tap "Enter URL manually"
5. Type the IP address from terminal

### Step 5: Test the App! 🎉

---

## 🔥 Quick Test Checklist

Once app loads on your phone, test:

### ✅ Basic Features
- [ ] App loads without errors
- [ ] GPS location shows correctly
- [ ] Language picker works
- [ ] Text input for emergency description

### ✅ Camera & Photos
- [ ] Camera button opens camera
- [ ] Take photo works
- [ ] Gallery picker works
- [ ] Photo preview shows
- [ ] Remove photo works

### ✅ Voice & Audio
- [ ] Voice recorder button responds
- [ ] Hold to record works
- [ ] Haptic feedback on SOS button

### ✅ SOS Flow
- [ ] Hold SOS button for 2 seconds
- [ ] Shows "Sending" screen
- [ ] Connects to backend (check network tab)
- [ ] Receives response from Render

---

## 🐛 Troubleshooting

### Issue: "Unable to connect to Metro"
**Solution**: Make sure phone and computer are on same WiFi network
```bash
# Restart with tunnel (slower but works across networks)
npm start -- --tunnel
```

### Issue: "Network request failed"
**Solution**: Check if backend is accessible
```bash
# Test from terminal
curl https://raksha-api-v2.onrender.com/health

# Should return: {"status":"ok"}
```

### Issue: Camera not working
**Solution**: Grant permissions when prompted
- Android: Settings > Apps > Expo Go > Permissions
- iOS: Settings > Expo Go > Allow Camera & Photos

### Issue: Location not updating
**Solution**: Enable location services
- Android: Settings > Location > On
- iOS: Settings > Privacy > Location Services > On

---

## 📊 Development Modes

### Development Build (Current)
- Uses Expo Go app
- Fast refresh on code changes
- Instant updates
- Perfect for testing

### Production Build (Later)
When ready to distribute:
```bash
# Android APK
eas build --platform android --profile preview

# iOS App
eas build --platform ios --profile preview
```

---

## 🔍 Debugging on Phone

### View Logs
Shake your phone to open developer menu:
- "Debug Remote JS" - Opens Chrome DevTools
- "Show Performance Monitor" - FPS/Memory
- "Reload" - Refresh app

### Console Logs
All `console.log()` appear in terminal where you ran `npm start`

---

## 🎯 SDK 54 Benefits

✅ Latest stable Expo version  
✅ Better performance  
✅ Improved compatibility  
✅ Latest React Native 0.76.7  
✅ Works with Expo Go on both Android & iOS  
✅ Production-ready  

---

## 📞 Backend Configuration

Your app connects to:
```
Backend: https://raksha-api-v2.onrender.com
API Key: 2a2542a63afb01dac370a5d95655a646b0f91a7c7766e6e17a14f6db89a00c6c
SMS: +18777804236 (Twilio)
```

All configured in `.env` - no changes needed!

---

## ✨ Ready to Test!

Run these commands now:
```bash
cd /home/abhi/Workspace/RAKSHA_Hackhazards/raksha/mobile
rm -rf node_modules package-lock.json
npm install
npm start
```

Then scan QR code with Expo Go app on your phone! 📱

Happy testing! 🚀
