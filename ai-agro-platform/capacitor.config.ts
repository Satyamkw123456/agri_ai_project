import type { CapacitorConfig } from '@capacitor/cli';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
const apkEnv = (process.env.APK_ENV || 'production').toLowerCase();
// Strictly use HTTPS scheme and disable cleartext for staging/production builds.
// Only allow HTTP WebView scheme when APK_ENV=local explicitly targets a local HTTP debug API.
const isDebugHttpApi = apkEnv === 'local' && /^http:\/\//i.test(apiUrl);

const config: CapacitorConfig = {
  appId: 'com.satyamagrotech.app',
  appName: 'Satyam Agrotech',
  webDir: 'out',
  server: {
    androidScheme: isDebugHttpApi ? 'http' : 'https',
    cleartext: isDebugHttpApi,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#081E26',
    buildOptions: {
      signingType: 'apksigner',
    },
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: false,
      backgroundColor: '#081E26',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#081E26',
      overlaysWebView: false,
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_satyam',
      iconColor: '#0E4D5C',
    },
  },
};

export default config;
