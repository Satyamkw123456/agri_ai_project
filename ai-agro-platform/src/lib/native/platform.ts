'use client';

/**
 * Unified Native Capacitor Platform Adapter
 *
 * Keeps native Android plugins decoupled and dynamically imported so the web
 * Next.js build runs cleanly with zero native runtime crashes.
 */

export function isNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (
    window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }
  ).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

/**
 * Compress an image file/dataUrl client-side on mobile connections while keeping
 * enough leaf detail for screening (max 1600px longest side, JPEG q=0.82).
 */
export async function compressImageFile(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (typeof window === 'undefined' || file.size < 350 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && file.type === 'image/jpeg') {
        resolve(file);
        return;
      }
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], cleanName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:(.*?);/);
  const mime = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(b64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

export const nativeCamera = {
  async captureOrPick(source: 'camera' | 'photos'): Promise<{ file: File | null; denied?: boolean; cancelled?: boolean; error?: string }> {
    if (!isNativePlatform()) {
      return { file: null, error: 'not-native' };
    }
    try {
      const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
      const perm = await Camera.requestPermissions({ permissions: [source === 'camera' ? 'camera' : 'photos'] });
      if (source === 'camera' && perm.camera === 'denied') {
        return { file: null, denied: true };
      }
      const photo = await Camera.getPhoto({
        quality: 85,
        width: 1600,
        height: 1600,
        resultType: CameraResultType.DataUrl,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        correctOrientation: true,
        saveToGallery: false,
      });
      if (!photo.dataUrl) return { file: null, cancelled: true };
      const raw = dataUrlToFile(photo.dataUrl, `crop-${Date.now()}.jpg`);
      const compressed = await compressImageFile(raw);
      return { file: compressed };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel|dismiss/i.test(msg)) return { file: null, cancelled: true };
      if (/denied|permission/i.test(msg)) return { file: null, denied: true };
      return { file: null, error: msg };
    }
  },
};

export const nativeLocation = {
  async getCurrentPosition(): Promise<{ latitude: number; longitude: number } | { error: string; denied?: boolean }> {
    if (isNativePlatform()) {
      try {
        const { Geolocation } = await import('@capacitor/geolocation');
        const perm = await Geolocation.requestPermissions({ permissions: ['location', 'coarseLocation'] });
        if (perm.location === 'denied' && perm.coarseLocation === 'denied') {
          return { error: 'Location permission denied.', denied: true };
        }
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
        });
        return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/denied|permission/i.test(msg)) return { error: 'Location permission denied.', denied: true };
        return { error: msg || 'Unable to read GPS location.' };
      }
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return { error: 'Geolocation is not supported in this browser.' };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) =>
          resolve({
            error: err.code === 1 ? 'Location permission denied.' : 'Unable to determine location.',
            denied: err.code === 1,
          }),
        { enableHighAccuracy: true, timeout: 12000 }
      );
    });
  },
};

/**
 * Hardware-backed encrypted key-value storage for sensitive auth tokens on Android/iOS.
 * Uses Android Keystore via @aparajita/capacitor-secure-storage (NOT plaintext SharedPreferences).
 * Falls back to sessionStorage/localStorage ONLY on regular web browsers.
 */
export const nativeSecureStorage = {
  async get(key: string): Promise<string | null> {
    if (isNativePlatform()) {
      try {
        const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
        const val = await SecureStorage.getItem(key);
        return typeof val === 'string' ? val : null;
      } catch {
        return null;
      }
    }
    return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
  },
  async set(key: string, value: string): Promise<void> {
    if (isNativePlatform()) {
      try {
        const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
        await SecureStorage.setItem(key, value);
        // Never duplicate sensitive long-lived refresh tokens in plaintext Preferences
        return;
      } catch {
        // fail closed instead of silently writing refresh token to plaintext Preferences
        return;
      }
    }
    if (typeof window !== 'undefined') localStorage.setItem(key, value);
  },
  async remove(key: string): Promise<void> {
    if (isNativePlatform()) {
      try {
        const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
        await SecureStorage.removeItem(key);
      } catch {
        // ignore missing key
      }
    }
    if (typeof window !== 'undefined') localStorage.removeItem(key);
  },
};

export const nativePrefs = {
  async get(key: string): Promise<string | null> {
    if (isNativePlatform()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const { value } = await Preferences.get({ key });
        return value ?? null;
      } catch {
        // fall through
      }
    }
    return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
  },
  async set(key: string, value: string): Promise<void> {
    if (typeof window !== 'undefined') localStorage.setItem(key, value);
    if (isNativePlatform()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key, value });
      } catch {
        // ignore
      }
    }
  },
  async remove(key: string): Promise<void> {
    if (typeof window !== 'undefined') localStorage.removeItem(key);
    if (isNativePlatform()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key });
      } catch {
        // ignore
      }
    }
  },
};

export const nativeNetwork = {
  async getOnline(): Promise<boolean> {
    if (isNativePlatform()) {
      try {
        const { Network } = await import('@capacitor/network');
        const status = await Network.getStatus();
        return Boolean(status.connected);
      } catch {
        // fall through
      }
    }
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  },
  async subscribe(onChange: (connected: boolean) => void): Promise<() => void> {
    if (isNativePlatform()) {
      try {
        const { Network } = await import('@capacitor/network');
        const handle = await Network.addListener('networkStatusChange', (s) => onChange(Boolean(s.connected)));
        return () => {
          void handle.remove();
        };
      } catch {
        // fall through to window events
      }
    }
    const onOnline = () => onChange(true);
    const onOffline = () => onChange(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  },
};

function stableNotificationId(eventId: string): number {
  let hash = 0;
  for (let i = 0; i < eventId.length; i++) {
    hash = (hash * 31 + eventId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2147483000 || 1;
}

export const nativeNotifications = {
  async scheduleTaskReminder(task: { id: string; title: string; body?: string; at: Date }): Promise<boolean> {
    if (!isNativePlatform()) return false;
    if (task.at.getTime() <= Date.now() + 5000) return false;
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return false;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: stableNotificationId(task.id),
            title: task.title,
            body: task.body || 'Scheduled farm task reminder from Satyam Agrotech.',
            schedule: { at: task.at },
            extra: { route: '/dashboard/calendar', taskId: task.id },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  },
  async cancelTaskReminder(taskId: string): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      await LocalNotifications.cancel({ notifications: [{ id: stableNotificationId(taskId) }] });
    } catch {
      // ignore
    }
  },
};

export const nativeFiles = {
  async saveAndShareBlob(blob: Blob, filename: string): Promise<boolean> {
    if (!isNativePlatform()) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    }
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const s = String(reader.result || '');
          resolve(s.includes(',') ? s.split(',')[1] : s);
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
      const saved = await Filesystem.writeFile({
        path: safeName,
        data: base64,
        directory: Directory.Cache,
      });
      await Share.share({
        title: safeName,
        url: saved.uri,
        dialogTitle: 'Save or share report',
      });
      return true;
    } catch {
      return false;
    }
  },
};

export const nativeSpeech = {
  async isRecognitionAvailable(): Promise<boolean> {
    if (isNativePlatform()) {
      try {
        const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
        const { available } = await SpeechRecognition.available();
        return Boolean(available);
      } catch {
        return false;
      }
    }
    return (
      typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
    );
  },

  async recognizeOnce(
    locale: string
  ): Promise<{ text?: string; denied?: boolean; cancelled?: boolean; error?: string }> {
    if (!isNativePlatform()) return { error: 'not-native' };
    try {
      const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
      const avail = await SpeechRecognition.available();
      if (!avail.available) {
        return { error: 'Speech recognition is not available on this Android device.' };
      }
      const perm = await SpeechRecognition.requestPermissions();
      if (perm.speechRecognition !== 'granted') {
        return { denied: true, error: 'Microphone permission denied.' };
      }
      const result = await SpeechRecognition.start({
        language: locale,
        maxResults: 1,
        partialResults: false,
        popup: false,
      });
      const text = result?.matches?.[0]?.trim();
      return text ? { text } : { error: 'No speech detected. Please speak clearly.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel|abort/i.test(msg)) return { cancelled: true };
      if (/denied|permission/i.test(msg)) return { denied: true, error: 'Microphone permission denied.' };
      return { error: msg || 'Voice recognition failed.' };
    }
  },

  async stopRecognition(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
      await SpeechRecognition.stop();
    } catch {
      // ignore
    }
  },

  async listSupportedTtsLanguages(): Promise<string[]> {
    if (!isNativePlatform()) return [];
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      const { languages } = await TextToSpeech.getSupportedLanguages();
      return Array.isArray(languages) ? languages : [];
    } catch {
      return [];
    }
  },

  async speakNative(text: string, locale: string, rate = 1.0): Promise<{ ok: boolean; error?: string }> {
    if (!isNativePlatform()) return { ok: false, error: 'not-native' };
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      const { supported } = await TextToSpeech.isLanguageSupported({ lang: locale });
      if (!supported) {
        return { ok: false, error: 'unsupported-language' };
      }
      await TextToSpeech.stop().catch(() => {});
      await TextToSpeech.speak({
        text,
        lang: locale,
        rate,
        pitch: 1.0,
        volume: 1.0,
        category: 'ambient',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'TTS failed' };
    }
  },

  async stopNativeTts(): Promise<void> {
    if (!isNativePlatform()) return;
    try {
      const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
      await TextToSpeech.stop();
    } catch {
      // ignore
    }
  },
};

export async function initializeNativeShell(handlers: {
  onBackButton: () => void;
  onResume?: () => void;
  onNotificationRoute?: (route: string) => void;
}): Promise<() => void> {
  if (!isNativePlatform()) return () => {};
  const cleanups: Array<() => void> = [];

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    await StatusBar.setBackgroundColor({ color: '#081E26' }).catch(() => {});
  } catch {
    // non-fatal
  }

  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    setTimeout(() => {
      void SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {});
    }, 250);
  } catch {
    // non-fatal
  }

  try {
    const { App } = await import('@capacitor/app');
    const backHandle = await App.addListener('backButton', () => handlers.onBackButton());
    cleanups.push(() => void backHandle.remove());

    if (handlers.onResume) {
      const stateHandle = await App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) handlers.onResume?.();
      });
      cleanups.push(() => void stateHandle.remove());
    }
  } catch {
    // non-fatal
  }

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const tapHandle = await LocalNotifications.addListener('localNotificationActionPerformed', (ev) => {
      const route = ev?.notification?.extra?.route;
      if (typeof route === 'string' && route.startsWith('/dashboard')) {
        handlers.onNotificationRoute?.(route);
      }
    });
    cleanups.push(() => void tapHandle.remove());
  } catch {
    // non-fatal
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
