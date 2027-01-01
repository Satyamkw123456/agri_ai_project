'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Camera,
  Upload,
  Loader2,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  History,
  WifiOff,
  X,
} from 'lucide-react';
import { apiService } from '@/services/apiService';
import { offlineService } from '@/services/offlineService';
import { resolveMediaUrl } from '@/lib/api';
import { compressImageFile, isNativePlatform, nativeCamera } from '@/lib/native/platform';
import { useAppSelector } from '@/store/hooks';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import { VoiceInput, SpeakButton } from '@/components/ui/VoiceInput';
import {
  PageHeader,
  DSCard,
  DSCardContent,
  DSButton,
  Badge,
  Label,
  Select,
  Textarea,
  InfoBanner,
  ErrorBanner,
  useToast,
} from '@/components/ui/primitives';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
const CROP_OPTIONS = [
  'Wheat', 'Rice', 'Cotton', 'Soybean', 'Tomato', 'Onion', 'Potato',
  'Sugarcane', 'Maize', 'Pomegranate', 'Grapes', 'Chilli', 'Other',
];

interface ScanResult {
  id: string;
  cropType: string;
  disease: string;
  confidence: number | null;
  severity: string;
  description?: string;
  treatment?: {
    chemical?: string;
    organic?: string;
    preventive?: string;
  };
  costEstimate?: string;
  urgency?: string;
  provider?: string;
  modelVersion?: string;
  disclaimer?: string;
  imageUrl?: string;
}

export default function DiseaseDetectPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { farms, selectedFarmId } = useFarmerContext();
  const { notify } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [cropType, setCropType] = useState('Tomato');
  const [farmId, setFarmId] = useState(selectedFarmId || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<'helpful' | 'inaccurate' | null>(null);

  const handleSelectFile = async (selected: File | null) => {
    setError(null);
    setResult(null);
    setQueuedOffline(false);
    setFeedbackSent(null);
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError('Image size must not exceed 10 MB.');
      return;
    }
    const optimized = await compressImageFile(selected);
    setFile(optimized);
    setPreview(URL.createObjectURL(optimized));
  };

  const handleNativePick = async (source: 'camera' | 'photos') => {
    if (!isNativePlatform()) {
      if (source === 'camera') cameraRef.current?.click();
      else fileRef.current?.click();
      return;
    }
    const res = await nativeCamera.captureOrPick(source);
    if (res.cancelled) return;
    if (res.denied) {
      setError(
        source === 'camera'
          ? 'Camera permission denied. Enable camera access in Android Settings or upload from Gallery.'
          : 'Gallery permission denied. Enable photo access in Android Settings.'
      );
      return;
    }
    if (res.file) {
      setError(null);
      setResult(null);
      setQueuedOffline(false);
      setFeedbackSent(null);
      setFile(res.file);
      setPreview(URL.createObjectURL(res.file));
      return;
    }
    if (res.error) {
      setError(res.error);
    }
  };

  const clearSelection = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setResult(null);
    setError(null);
    setQueuedOffline(false);
    setFeedbackSent(null);
    if (fileRef.current) fileRef.current.value = '';
    if (cameraRef.current) cameraRef.current.value = '';
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!file) {
      setError('Please upload or capture a crop leaf image first.');
      return;
    }
    setError(null);
    setSubmitting(true);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        await offlineService.queueScan({
          userId: user?.id || 'anonymous',
          file,
          cropType,
          farmId: farmId || selectedFarmId || null,
          notes,
        });
        setQueuedOffline(true);
        notify('Offline: scan queued locally. It is NOT yet uploaded to the server.', 'warning');
      } catch {
        setError('Unable to queue image locally in this browser.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const res = (await apiService.scanImage(
        file,
        cropType,
        undefined,
        farmId || selectedFarmId || undefined,
        notes || undefined
      )) as { scan: ScanResult };
      setResult(res.scan);
      notify('Crop screening completed and saved to your scan history.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze this image right now.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedback = async (feedback: 'helpful' | 'inaccurate') => {
    if (!result?.id) return;
    try {
      await apiService.submitScanFeedback(result.id, feedback);
      setFeedbackSent(feedback);
      notify('Feedback saved for quality review.', 'success');
    } catch {
      notify('Could not submit feedback right now.', 'error');
    }
  };

  const speechSummary = result
    ? `Preliminary screening for ${result.cropType}: ${result.disease}. Severity: ${result.severity}. ${result.description || ''} ${result.treatment?.organic ? `Organic option: ${result.treatment.organic}.` : ''} Always confirm with a local Krishi Vigyan Kendra.`
    : '';

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Crop AI Scan' }]}
        title="Crop AI Disease Screening"
        description="Upload or capture a clear leaf photo for preliminary AI screening. All completed scans are persisted to your account history."
        actions={
          <Link href="/dashboard/scan-history">
            <DSButton variant="outline" size="sm">
              <History className="w-4 h-4" /> View History
            </DSButton>
          </Link>
        }
      />

      <InfoBanner tone="amber" className="mb-6">
        <strong>Important Notice:</strong> AI predictions are preliminary screening guidance only — <strong>not confirmed diagnoses</strong>. Consult a local Krishi Vigyan Kendra (KVK) or qualified agronomist before applying consequential chemical treatments.
      </InfoBanner>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Upload & Input Column */}
        <DSCard className="lg:col-span-5">
          <DSCardContent>
            <form onSubmit={handleAnalyze} className="space-y-4">
              {/* Dropzone */}
              <div className="border-2 border-dashed border-[#BDD8DC] bg-[#F7F9F7] rounded-2xl p-5 text-center">
                {preview ? (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Selected crop leaf preview"
                      className="w-full h-56 object-cover rounded-xl border border-[#D5E0DE]"
                    />
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Remove selected image"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-[#0D2026]/80 text-white hover:bg-[#B42318] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <p className="text-xs text-[#536B72] mt-2 truncate">{file?.name} ({((file?.size || 0) / 1024).toFixed(0)} KB)</p>
                  </div>
                ) : (
                  <div className="py-6">
                    <div className="w-12 h-12 rounded-2xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mx-auto mb-3">
                      <Camera className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-[#0D2026]">Choose a clear daylight leaf photo</p>
                    <p className="text-xs text-[#536B72] mt-1">JPEG, PNG, or WebP · Max 10 MB</p>
                    <div className="flex items-center justify-center gap-2.5 mt-4 flex-wrap">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                      />
                      <input
                        ref={cameraRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                      />
                      <DSButton size="sm" variant="outline" onClick={() => void handleNativePick('photos')}>
                        <Upload className="w-4 h-4" /> Upload Photo
                      </DSButton>
                      <DSButton size="sm" variant="secondary" onClick={() => void handleNativePick('camera')}>
                        <Camera className="w-4 h-4" /> Use Camera
                      </DSButton>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="scan-crop" required>Crop Type</Label>
                  <Select id="scan-crop" value={cropType} onChange={(e) => setCropType(e.target.value)}>
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="scan-farm">Linked Farm Plot</Label>
                  <Select
                    id="scan-farm"
                    value={farmId || selectedFarmId}
                    onChange={(e) => setFarmId(e.target.value)}
                  >
                    <option value="">None (unlinked)</option>
                    {farms.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="scan-notes" className="mb-0">Observed Symptoms (Optional)</Label>
                  <VoiceInput
                    compact={false}
                    language={user?.language || 'en'}
                    onResult={(text) => setNotes((prev) => `${prev}${prev ? ' ' : ''}${text}`)}
                    onErrorMessage={(msg) => notify(msg, 'warning')}
                  />
                </div>
                <Textarea
                  id="scan-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe spots, yellowing, curling, or use Voice to dictate..."
                />
              </div>

              {error && <ErrorBanner message={error} onRetry={file ? () => handleAnalyze() : undefined} />}

              {queuedOffline && (
                <div className="p-4 rounded-xl bg-[#EBF5FB] border border-[#B8DAF0] text-[#1D74A8] text-xs flex items-start gap-2.5">
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Pending Offline Sync:</strong> This image is stored only in your browser queue (no credentials stored). It has <strong>not</strong> been analyzed or saved on the server yet.
                  </div>
                </div>
              )}

              <DSButton type="submit" size="lg" loading={submitting} disabled={!file} className="w-full">
                {submitting ? 'Analyzing Leaf Image...' : 'Run Screening Analysis'}
              </DSButton>
            </form>
          </DSCardContent>
        </DSCard>

        {/* Results Column */}
        <DSCard className="lg:col-span-7 flex flex-col">
          <DSCardContent className="flex-1 flex flex-col">
            {submitting ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
                <Loader2 className="w-10 h-10 text-[#0E4D5C] animate-spin mb-4" />
                <h2 className="text-lg font-bold text-[#0D2026]">Uploading & Screening Image...</h2>
                <p className="text-sm text-[#536B72] mt-1 max-w-sm">
                  Validating file format, persisting scan record, and querying the configured vision model.
                </p>
              </div>
            ) : !result ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center text-[#536B72]">
                <Camera className="w-12 h-12 text-[#BDD8DC] mb-3" />
                <h2 className="text-base font-bold text-[#0D2026]">Ready for screening</h2>
                <p className="text-sm mt-1 max-w-md">
                  Upload a leaf photo and click <strong>Run Screening Analysis</strong>. Real results from the backend vision service will appear here with safety notes and next steps.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E3ECEB]">
                  <div className="flex items-start gap-4">
                    {result.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveMediaUrl(result.imageUrl)}
                        alt={result.cropType}
                        className="w-20 h-20 rounded-xl object-cover border border-[#D5E0DE] shrink-0"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Badge tone="amber">AI Prediction — Unverified</Badge>
                        <Badge tone={['high', 'severe', 'critical'].includes((result.severity || '').toLowerCase()) ? 'danger' : 'sage'}>
                          {result.severity || 'Unknown'} Severity
                        </Badge>
                      </div>
                      <h2 className="text-xl font-extrabold text-[#0D2026]">{result.disease}</h2>
                      <p className="text-xs text-[#536B72] mt-0.5">
                        Crop: <strong>{result.cropType}</strong>
                        {result.provider && ` · Provider: ${result.provider}`}
                        {result.modelVersion && ` (${result.modelVersion})`}
                      </p>
                    </div>
                  </div>
                  <SpeakButton text={speechSummary} language={user?.language || 'en'} />
                </div>

                {/* Model Confidence (shown ONLY when genuinely returned) */}
                {result.confidence !== null && result.confidence !== undefined ? (
                  <div className="p-4 rounded-xl bg-[#F7F9F7] border border-[#D5E0DE]">
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#3B5259]">Reported Model Confidence (not measured accuracy)</span>
                      <span className="text-[#0E4D5C] tabular-nums">{result.confidence}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#D5E0DE] overflow-hidden">
                      <div className="h-full bg-[#237A3B] rounded-full" style={{ width: `${Math.min(100, Math.max(0, result.confidence))}%` }} />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#536B72] italic">No numeric confidence value was returned by the model.</p>
                )}

                {result.description && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#536B72] mb-1">Observed Summary</h3>
                    <p className="text-sm text-[#0D2026] leading-relaxed">{result.description}</p>
                  </div>
                )}

                {/* Recommended Next Steps */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#E6F1F3] border border-[#BDD8DC]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0E4D5C] mb-1.5">Organic / Cultural Option</h3>
                    <p className="text-sm text-[#0D2026] leading-relaxed">
                      {result.treatment?.organic || 'No specific organic recommendation returned. Inspect field and isolate affected foliage.'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FDF0E5] border border-[#F0C9AA]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#9A4D16] mb-1.5">Chemical Option (Verify Label & KVK)</h3>
                    <p className="text-sm text-[#0D2026] leading-relaxed">
                      {result.treatment?.chemical || 'Consult a qualified agronomist before choosing chemical controls.'}
                    </p>
                  </div>
                </div>

                {result.treatment?.preventive && (
                  <div className="p-4 rounded-xl bg-white border border-[#D5E0DE]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#3B5259] mb-1.5">Preventive Next Steps</h3>
                    <p className="text-sm text-[#3B5259] leading-relaxed">{result.treatment.preventive}</p>
                  </div>
                )}

                <div className="flex items-start gap-2 text-xs text-[#7A4F07] bg-[#FBF3DE] border border-[#EED59B] rounded-xl p-3">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {result.disclaimer || 'Preliminary AI guidance only. Always wear appropriate PPE and verify with your local KVK before spraying.'}
                  </span>
                </div>

                {/* Feedback & actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E3ECEB]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#536B72]">Helpful?</span>
                    <DSButton
                      size="sm"
                      variant={feedbackSent === 'helpful' ? 'primary' : 'outline'}
                      onClick={() => handleFeedback('helpful')}
                      disabled={Boolean(feedbackSent)}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" /> Yes
                    </DSButton>
                    <DSButton
                      size="sm"
                      variant={feedbackSent === 'inaccurate' ? 'danger' : 'outline'}
                      onClick={() => handleFeedback('inaccurate')}
                      disabled={Boolean(feedbackSent)}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" /> Needs Review
                    </DSButton>
                    {feedbackSent && <CheckCircle2 className="w-4 h-4 text-[#237A3B]" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <DSButton size="sm" variant="ghost" onClick={clearSelection}>
                      <RefreshCw className="w-3.5 h-3.5" /> New Scan
                    </DSButton>
                    <Link href="/dashboard/calendar">
                      <DSButton size="sm" variant="secondary">Schedule Follow-up</DSButton>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </DSCardContent>
        </DSCard>
      </div>
    </div>
  );
}
