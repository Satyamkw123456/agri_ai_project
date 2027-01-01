'use client';

import React, { useState, useCallback, useRef, useEffect, useSyncExternalStore } from 'react';
import { Mic, MicOff, Volume2, Square, Check, RotateCcw, X, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';
import { SpeechRecognitionEvent } from '@/types';
import { isNativePlatform, nativeSpeech } from '@/lib/native/platform';

interface VoiceInputProps {
  onResult: (text: string) => void;
  onErrorMessage?: (message: string) => void;
  className?: string;
  language?: string;
  compact?: boolean;
  /** When true, displays an editable transcript preview before confirming (ideal for forms & calendar). */
  requirePreview?: boolean;
}

const emptySubscribe = () => () => {};
const getSpeechSupport = () =>
  typeof window !== 'undefined' &&
  (isNativePlatform() || 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

const getSynthSupport = () =>
  typeof window !== 'undefined' && (isNativePlatform() || 'speechSynthesis' in window);

export function mapSpeechLocale(lang?: string): string {
  const code = String(lang || 'en').toLowerCase();
  if (code.startsWith('hi')) return 'hi-IN';
  if (code.startsWith('mr')) return 'mr-IN';
  return 'en-IN';
}

function languageName(lang?: string): string {
  const code = String(lang || 'en').toLowerCase();
  if (code.startsWith('hi')) return 'Hindi';
  if (code.startsWith('mr')) return 'Marathi';
  return 'English';
}

/**
 * Find an installed browser TTS voice matching the requested language strictly.
 * Never returns an English voice for Marathi/Hindi text.
 */
function findMatchingVoice(voices: SpeechSynthesisVoice[], locale: string): SpeechSynthesisVoice | null {
  const prefix = locale.slice(0, 2).toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
  if (exact) return exact;
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
}

/**
 * Accessible Voice Input:
 * - Explicit user gesture required before requesting microphone permission.
 * - Automatically aborts microphone capture on unmount/navigation.
 * - Handles permission denial, no-speech, network error, audio-capture & unsupported browsers.
 * - Optional editable preview step with Confirm / Retry / Cancel.
 * - Never stores raw audio.
 */
export function VoiceInput({
  onResult,
  onErrorMessage,
  className,
  language = 'en',
  compact = false,
  requirePreview = false,
}: VoiceInputProps) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<'idle' | 'listening' | 'processing' | 'preview'>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [draftTranscript, setDraftTranscript] = useState('');
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);

  const supported = useSyncExternalStore(emptySubscribe, getSpeechSupport, () => false);

  const stopAndAbort = useCallback(() => {
    if (isNativePlatform()) {
      void nativeSpeech.stopRecognition();
    }
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore already-stopped errors
    }
    recognitionRef.current = null;
  }, []);

  // Stop microphone immediately if the user navigates away or unmounts component
  useEffect(() => {
    return () => {
      stopAndAbort();
    };
  }, [stopAndAbort]);

  const stopListening = useCallback(() => {
    if (isNativePlatform()) {
      void nativeSpeech.stopRecognition();
      setPhase('idle');
      setStatusMessage(null);
      return;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setPhase('idle');
    setStatusMessage(null);
  }, []);

  const toggleListening = useCallback(() => {
    if (phase === 'listening') {
      stopListening();
      return;
    }

    const locale = mapSpeechLocale(language);

    // Native Android Capacitor SpeechRecognizer path
    if (isNativePlatform()) {
      setStatusMessage(t('voice.listening', { locale, defaultValue: `Listening (${locale})...` }));
      setPhase('listening');
      void nativeSpeech.recognizeOnce(locale).then((res) => {
        if (res.cancelled) {
          setPhase('idle');
          setStatusMessage(null);
          return;
        }
        if (res.text) {
          if (requirePreview) {
            setDraftTranscript(res.text);
            setPhase('preview');
            setStatusMessage(null);
          } else {
            onResult(res.text);
            setPhase('idle');
            setStatusMessage(null);
          }
          return;
        }
        const msg = res.denied
          ? t('voice.permissionDenied', 'Microphone permission was denied. Allow microphone access in Android settings or type instead.')
          : res.error || t('voice.noSpeech', 'No speech detected. Tap the microphone and speak clearly.');
        setStatusMessage(msg);
        onErrorMessage?.(msg);
        setPhase('idle');
      });
      return;
    }

    if (!supported) {
      const msg = t('voice.unsupported', 'Voice input is not supported in this browser. Please type instead.');
      setStatusMessage(msg);
      onErrorMessage?.(msg);
      return;
    }

    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return;

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        setPhase('processing');
        const current = event.resultIndex ?? 0;
        const transcript = event.results?.[current]?.[0]?.transcript?.trim();
        if (transcript) {
          if (requirePreview) {
            setDraftTranscript(transcript);
            setPhase('preview');
            setStatusMessage(null);
          } else {
            onResult(transcript);
            setPhase('idle');
            setStatusMessage(null);
          }
        } else {
          setPhase('idle');
          setStatusMessage(null);
        }
      };

      recognition.onerror = (event: Event & { error?: string }) => {
        const errCode = event?.error;
        let msg = t('voice.noSpeech', 'No speech detected. Tap the microphone and speak clearly.');
        if (errCode === 'not-allowed' || errCode === 'permission-denied') {
          msg = t('voice.permissionDenied', 'Microphone permission was denied. Allow microphone access in browser settings or type instead.');
        } else if (errCode === 'network') {
          msg = t('voice.networkError', 'Voice recognition needs an active internet connection. Please type your text instead.');
        } else if (errCode === 'audio-capture') {
          msg = 'No microphone detected on this device. Please type instead.';
        } else if (errCode === 'aborted') {
          setPhase('idle');
          setStatusMessage(null);
          return;
        }
        setStatusMessage(msg);
        onErrorMessage?.(msg);
        setPhase('idle');
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setPhase((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognitionRef.current = recognition;
      setStatusMessage(t('voice.listening', { locale, defaultValue: `Listening (${locale})...` }));
      setPhase('listening');
      recognition.start();
    } catch {
      const msg = t('voice.unsupported', 'Unable to start microphone. Please use text input instead.');
      setStatusMessage(msg);
      onErrorMessage?.(msg);
      setPhase('idle');
    }
  }, [phase, supported, language, onResult, onErrorMessage, stopListening, requirePreview, t]);

  const confirmPreview = () => {
    const cleaned = draftTranscript.trim();
    if (cleaned) onResult(cleaned);
    setDraftTranscript('');
    setPhase('idle');
  };

  return (
    <div className={clsx('relative inline-flex items-center gap-1.5', className)}>
      <button
        type="button"
        onClick={toggleListening}
        aria-pressed={phase === 'listening'}
        aria-label={
          !supported
            ? t('voice.unsupported', 'Voice input unavailable in this browser')
            : phase === 'listening'
              ? t('voice.stop', 'Stop')
              : `${t('voice.start', 'Voice')} (${mapSpeechLocale(language)})`
        }
        title={
          !supported
            ? t('voice.unsupported', 'Voice input not supported in this browser (type instead)')
            : phase === 'listening'
              ? t('voice.stop', 'Stop listening')
              : `${t('voice.start', 'Speak')} (${mapSpeechLocale(language)})`
        }
        className={clsx(
          'inline-flex items-center justify-center gap-1.5 rounded-[9px] border font-semibold transition-all duration-[120ms] cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D5C] focus-visible:ring-offset-2',
          compact ? 'w-11 h-11 p-0' : 'min-h-[44px] px-3.5 text-xs',
          phase === 'listening'
            ? 'bg-[#B42318] text-white border-[#B42318]'
            : supported
              ? 'bg-white text-[#0E4D5C] border-[#9CB3AD] hover:bg-[#EAF1EF]'
              : 'bg-[#EAF1EF] text-[#496168] border-[#CAD8D4]'
        )}
      >
        {phase === 'listening' ? (
          <>
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            {!compact && <span>{t('voice.stop', 'Stop')}</span>}
            {compact && <MicOff className="w-4 h-4" />}
          </>
        ) : (
          <>
            <Mic className="w-4 h-4" />
            {!compact && <span>{supported ? t('voice.start', 'Voice') : t('voice.noMic', 'No Mic')}</span>}
          </>
        )}
      </button>

      {statusMessage && !compact && phase !== 'preview' && (
        <span role="status" aria-live="polite" className="text-[11px] text-[#496168] max-w-[220px] leading-tight">
          {statusMessage}
        </span>
      )}

      {/* Editable Transcript Preview Modal */}
      {phase === 'preview' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('voice.previewTitle', 'Review Transcript')}
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#081E26]/55"
        >
          <div className="w-full max-w-md bg-white border border-[#CAD8D4] rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#172D32]">
                {t('voice.previewTitle', 'Review Transcript')} ({mapSpeechLocale(language)})
              </h3>
              <button
                type="button"
                aria-label={t('common.cancel', 'Cancel')}
                onClick={() => { setDraftTranscript(''); setPhase('idle'); }}
                className="p-1.5 rounded-lg hover:bg-[#EAF1EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={draftTranscript}
              onChange={(e) => setDraftTranscript(e.target.value)}
              className="w-full px-3 py-2 rounded-[8px] border border-[#9CB3AD] text-sm text-[#172D32] focus:outline-none focus:border-[#0E4D5C]"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => { setDraftTranscript(''); setPhase('idle'); toggleListening(); }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[8px] border border-[#9CB3AD] text-xs font-semibold text-[#172D32] hover:bg-[#EAF1EF] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t('voice.retry', 'Speak Again')}
              </button>
              <button
                type="button"
                onClick={confirmPreview}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-[#0E4D5C] text-white text-xs font-semibold hover:bg-[#0D3B46] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> {t('voice.useText', 'Use Text')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Accessible Text-to-Speech button with STRICT language-voice verification.
 * Checks installed device voices and NEVER silently reads Marathi/Hindi using an English voice.
 */
export function SpeakButton({
  text,
  language = 'en',
  className,
}: {
  text: string;
  language?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const [speaking, setSpeaking] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [nativeLangs, setNativeLangs] = useState<string[]>([]);
  const [warning, setWarning] = useState<string | null>(null);
  const supported = useSyncExternalStore(emptySubscribe, getSynthSupport, () => false);

  useEffect(() => {
    if (!supported) return;
    if (isNativePlatform()) {
      void nativeSpeech.listSupportedTtsLanguages().then((langs) => setNativeLangs(langs));
      return () => {
        void nativeSpeech.stopNativeTts();
      };
    }
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  if (!supported || !text) return null;

  const locale = mapSpeechLocale(language);
  const prefix = locale.slice(0, 2).toLowerCase();
  const isNative = isNativePlatform();
  const matchedVoice = isNative
    ? null
    : voices.length > 0
      ? findMatchingVoice(voices, locale)
      : null;
  const nativeSupported =
    isNative &&
    (nativeLangs.length === 0 ||
      nativeLangs.some((l) => l.toLowerCase().replace('_', '-').startsWith(prefix)));
  const voicesLoaded = isNative ? nativeLangs.length > 0 : voices.length > 0;
  const missingMatchingVoice = isNative ? voicesLoaded && !nativeSupported : voicesLoaded && !matchedVoice;

  const toggleSpeak = () => {
    if (speaking) {
      if (isNative) void nativeSpeech.stopNativeTts();
      else window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    if (isNative) {
      setWarning(null);
      setSpeaking(true);
      void nativeSpeech.speakNative(text, locale, rate).then((res) => {
        if (!res.ok) {
          const langLabel = languageName(language);
          setWarning(
            res.error === 'unsupported-language'
              ? t('voice.noMatchingVoice', {
                  language: langLabel,
                  defaultValue: `No ${langLabel} voice is installed on this Android device. Install ${langLabel} speech data in Android Settings.`,
                })
              : res.error || 'Voice playback failed.'
          );
        }
        setSpeaking(false);
      });
      return;
    }

    const available = window.speechSynthesis.getVoices();
    const voice = findMatchingVoice(available, locale);
    if (!voice) {
      const langLabel = languageName(language);
      setWarning(
        t('voice.noMatchingVoice', {
          language: langLabel,
          defaultValue: `No ${langLabel} voice is installed on this device. Reading is disabled to avoid speaking in the wrong accent.`,
        })
      );
      return;
    }

    setWarning(null);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang || locale;
    utterance.rate = rate;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const cycleRate = () => {
    setRate((prev) => (prev === 1.0 ? 0.8 : prev === 0.8 ? 1.2 : 1.0));
  };

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={toggleSpeak}
        aria-label={speaking ? t('voice.stopSpeaking', 'Stop') : t('voice.listen', 'Listen')}
        title={
          missingMatchingVoice
            ? `No ${languageName(language)} voice installed on this device`
            : speaking
              ? t('voice.stopSpeaking', 'Stop speaking')
              : `${t('voice.listen', 'Listen')} (${locale})`
        }
        className={clsx(
          'inline-flex items-center gap-1 px-2.5 py-1 min-h-[34px] rounded-[8px] text-xs font-medium transition-colors cursor-pointer',
          speaking
            ? 'bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]'
            : missingMatchingVoice
              ? 'bg-[#EAF1EF] text-[#536B72] border border-[#CAD8D4]'
              : 'text-[#496168] hover:text-[#0E4D5C] hover:bg-[#EAF1EF] border border-transparent',
          className
        )}
      >
        {speaking ? (
          <Square className="w-3.5 h-3.5 fill-current" />
        ) : missingMatchingVoice ? (
          <VolumeX className="w-3.5 h-3.5" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
        <span>{speaking ? t('voice.stopSpeaking', 'Stop') : t('voice.listen', 'Listen')}</span>
      </button>
      <button
        type="button"
        onClick={cycleRate}
        aria-label={`Speech speed ${rate}x`}
        title="Change reading speed"
        className="px-1.5 py-1 min-h-[30px] rounded-[6px] text-[10px] font-bold text-[#496168] hover:bg-[#EAF1EF] border border-[#CAD8D4] tabular-nums cursor-pointer"
      >
        {rate.toFixed(1)}×
      </button>
      {warning && (
        <span role="status" className="text-[10px] text-[#7A4F07] bg-[#FBF3DE] border border-[#EED59B] px-2 py-0.5 rounded">
          {warning}
        </span>
      )}
    </span>
  );
}
