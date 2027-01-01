/**
 * Pure Web Browser Utilities (Zero Capacitor / Native Dependencies)
 * Works across desktop, tablet, and mobile web browsers.
 */

export async function compressImageFile(file: File, maxDim = 1400, quality = 0.82): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) return file;
  if (file.size < 450 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim) {
        resolve(file);
        return;
      }
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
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
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const ext = file.type === 'image/png' ? 'png' : 'jpg';
          const outName = file.name.replace(/\.[^.]+$/, '') + `.${ext}`;
          resolve(new File([blob], outName, { type: blob.type || 'image/jpeg' }));
        },
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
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

export function downloadBlob(blob: Blob, filename: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function getBrowserPosition(): Promise<
  { latitude: number; longitude: number } | { error: string; denied?: boolean }
> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { error: 'Geolocation is not supported by this browser. Enter coordinates or draw your plot manually.' };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        resolve({
          error:
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was denied. Allow location access in browser settings or place your plot marker manually.'
              : 'Unable to determine your current location. Please search or mark your plot manually on the map.',
          denied: err.code === err.PERMISSION_DENIED,
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}
