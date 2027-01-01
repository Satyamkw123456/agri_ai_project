'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  Navigation,
  Search,
  Sprout,
  Layers,
  Edit3,
  Clock,
  WifiOff,
  ShieldCheck,
} from 'lucide-react';
import { SatyamLogo } from '@/components/brand/SatyamLogo';
import { LaunchIntro } from '@/components/brand/LaunchIntro';
import { EmailOtpInput } from '@/components/auth/EmailOtpInput';
import { DSButton, ErrorBanner, Input, Label, Select } from '@/components/ui/primitives';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setLanguage } from '@/store/i18nSlice';
import { setSession, setUserState, type User } from '@/store/authSlice';
import { API_BASE_URL, classifyUserError, fetchApi, fetchWithTimeout } from '@/lib/api';
import { nativeLocation, nativeNetwork, nativePrefs } from '@/lib/native/platform';
import { getLocaleTag, normalizeAppLang } from '@/utils/i18n';

const TOTAL_STEPS = 7;
const STORAGE_KEY = 'satyam_onboarding_state';

const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Gujarat', 'Madhya Pradesh', 'Punjab', 'Haryana',
  'Uttar Pradesh', 'Rajasthan', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana',
  'West Bengal', 'Bihar', 'Odisha', 'Kerala', 'Assam', 'Chhattisgarh', 'Jharkhand',
];

const CROP_OPTIONS = [
  { key: 'Wheat', hi: 'गेहूं', mr: 'गहू' },
  { key: 'Rice', hi: 'धान / चावल', mr: 'भात / तांदूळ' },
  { key: 'Soybean', hi: 'सोयाबीन', mr: 'सोयाबीन' },
  { key: 'Cotton', hi: 'कपास', mr: 'कापूस' },
  { key: 'Sugarcane', hi: 'गन्ना', mr: 'ऊस' },
  { key: 'Onion', hi: 'प्याज', mr: 'कांदा' },
  { key: 'Tomato', hi: 'टमाटर', mr: 'टोमॅटो' },
  { key: 'Maize', hi: 'मक्का', mr: 'मका' },
  { key: 'Tur (Pigeon Pea)', hi: 'अरहर / तुअर', mr: 'तूर' },
  { key: 'Chana (Gram)', hi: 'चना', mr: 'हरभरा' },
  { key: 'Groundnut', hi: 'मूंगफली', mr: 'भुईमूग' },
  { key: 'Grapes', hi: 'अंगूर', mr: 'द्राक्षे' },
  { key: 'Pomegranate', hi: 'अनार', mr: 'डाळिंब' },
  { key: 'Banana', hi: 'केला', mr: 'केळी' },
  { key: 'Potato', hi: 'आलू', mr: 'बटाटा' },
  { key: 'Bajra', hi: 'बाजरा', mr: 'बाजरी' },
  { key: 'Jowar', hi: 'ज्वार', mr: 'ज्वारी' },
  { key: 'Chilli', hi: 'मिर्च', mr: 'मिरची' },
  { key: 'Turmeric', hi: 'हल्दी', mr: 'हळद' },
  { key: 'Orange', hi: 'संतरा', mr: 'संत्रा' },
];

interface SavedFarmSummary {
  id: string;
  name: string;
  cropType?: string | null;
  area?: number | null;
  areaUnit?: string | null;
  locationLabel?: string | null;
}

interface PersistedOnboarding {
  step: number;
  language: 'en' | 'hi' | 'mr';
  name: string;
  email: string;
  maskedEmail: string;
  challengeToken: string | null;
  verificationSent: boolean;
  emailDeliveryAvailable: boolean;
  emailUnavailableReason: string | null;
  farmName: string;
  state: string;
  district: string;
  village: string;
  mainCrop: string;
  farmArea: string;
  areaUnit: 'acres' | 'hectares' | 'guntha';
  latitude: number | null;
  longitude: number | null;
  savedFarm: SavedFarmSummary | null;
}

const DEFAULT_STATE: PersistedOnboarding = {
  step: 1,
  language: 'en',
  name: '',
  email: '',
  maskedEmail: '',
  challengeToken: null,
  verificationSent: false,
  emailDeliveryAvailable: true,
  emailUnavailableReason: null,
  farmName: '',
  state: 'Maharashtra',
  district: '',
  village: '',
  mainCrop: '',
  farmArea: '',
  areaUnit: 'acres',
  latitude: null,
  longitude: null,
  savedFarm: null,
};

export default function OnboardingPage() {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isAuthenticated, user } = useAppSelector((s) => s.auth);

  const [showIntro, setShowIntro] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [online, setOnline] = useState(true);

  const [step, setStep] = useState(1);
  const [lang, setLang] = useState<'en' | 'hi' | 'mr'>('en');

  // Step 3 — Account (passwords are NEVER written to localStorage/Preferences!)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [accountErr, setAccountErr] = useState<string | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);

  // Step 4 — Email verification
  const [maskedEmail, setMaskedEmail] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [emailDeliveryAvailable, setEmailDeliveryAvailable] = useState(true);
  const [emailUnavailableReason, setEmailUnavailableReason] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);
  const [verifyErrCode, setVerifyErrCode] = useState<string | null>(null);

  // Step 5 — Farm info
  const [farmName, setFarmName] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [mainCrop, setMainCrop] = useState('');
  const [cropSearch, setCropSearch] = useState('');
  const [farmArea, setFarmArea] = useState('');
  const [areaUnit, setAreaUnit] = useState<'acres' | 'hectares' | 'guntha'>('acres');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [farmErr, setFarmErr] = useState<string | null>(null);
  const [farmBusy, setFarmBusy] = useState(false);
  const [savedFarm, setSavedFarm] = useState<SavedFarmSummary | null>(null);

  // Step 6 — Boundary mode
  const [showManualArea, setShowManualArea] = useState(false);
  const [manualAreaInput, setManualAreaInput] = useState('');
  const [boundaryBusy, setBoundaryBusy] = useState(false);

  // Step 7 — Finish
  const [finishBusy, setFinishBusy] = useState(false);

  // Check connectivity
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void nativeNetwork.getOnline().then(setOnline);
    void nativeNetwork.subscribe(setOnline).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup?.();
  }, []);

  // Redirect already-onboarded authenticated users directly to dashboard
  useEffect(() => {
    if (!hydrated || !isAuthenticated || !user) return;
    if (user.onboardingCompleted && step <= 3) {
      router.replace('/dashboard');
    }
  }, [hydrated, isAuthenticated, user, step, router]);

  // Restore saved progress on mount
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const savedLang = await nativePrefs.get('agro_lang');
      const raw = (await nativePrefs.get(STORAGE_KEY)) || (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null);
      if (!active) return;

      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const requestedStep = params ? Number(params.get('step')) : NaN;

      if (savedLang) {
        const norm = normalizeAppLang(savedLang) as 'en' | 'hi' | 'mr';
        setLang(norm);
        i18n.changeLanguage(norm);
        dispatch(setLanguage(getLocaleTag(norm) as 'en-IN' | 'hi-IN' | 'mr-IN'));
        document.documentElement.lang = norm;
      }

      if (raw) {
        try {
          const parsed = { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<PersistedOnboarding>) };
          setStep(Number.isFinite(requestedStep) && requestedStep >= 1 && requestedStep <= 7 ? requestedStep : parsed.step || 1);
          if (!savedLang && parsed.language) {
            setLang(parsed.language);
            i18n.changeLanguage(parsed.language);
            document.documentElement.lang = parsed.language;
          }
          setName(parsed.name);
          setEmail(parsed.email);
          setMaskedEmail(parsed.maskedEmail);
          setChallengeToken(parsed.challengeToken);
          setVerificationSent(parsed.verificationSent);
          setEmailDeliveryAvailable(parsed.emailDeliveryAvailable);
          setEmailUnavailableReason(parsed.emailUnavailableReason);
          setFarmName(parsed.farmName);
          setState(parsed.state || 'Maharashtra');
          setDistrict(parsed.district);
          setVillage(parsed.village);
          setMainCrop(parsed.mainCrop);
          setFarmArea(parsed.farmArea);
          setAreaUnit(parsed.areaUnit || 'acres');
          setLatitude(parsed.latitude);
          setLongitude(parsed.longitude);
          setSavedFarm(parsed.savedFarm);
          if (parsed.farmArea) setManualAreaInput(parsed.farmArea);
        } catch {
          // ignore malformed saved state
        }
      } else if (Number.isFinite(requestedStep) && requestedStep >= 1 && requestedStep <= 7) {
        setStep(requestedStep);
      }

      setHydrated(true);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [dispatch, i18n]);

  // Persist non-secret onboarding progress automatically
  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedOnboarding = {
      step,
      language: lang,
      name,
      email,
      maskedEmail,
      challengeToken,
      verificationSent,
      emailDeliveryAvailable,
      emailUnavailableReason,
      farmName,
      state,
      district,
      village,
      mainCrop,
      farmArea,
      areaUnit,
      latitude,
      longitude,
      savedFarm,
    };
    void nativePrefs.set(STORAGE_KEY, JSON.stringify(payload));
  }, [
    hydrated, step, lang, name, email, maskedEmail, challengeToken, verificationSent,
    emailDeliveryAvailable, emailUnavailableReason, farmName, state, district, village,
    mainCrop, farmArea, areaUnit, latitude, longitude, savedFarm,
  ]);

  // Resend countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const applyLanguage = (code: 'en' | 'hi' | 'mr') => {
    setLang(code);
    i18n.changeLanguage(code);
    dispatch(setLanguage(getLocaleTag(code) as 'en-IN' | 'hi-IN' | 'mr-IN'));
    document.documentElement.lang = code;
    void nativePrefs.set('agro_lang', code);
  };

  const filteredCrops = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    if (!q) return CROP_OPTIONS;
    return CROP_OPTIONS.filter(
      (c) => c.key.toLowerCase().includes(q) || c.hi.toLowerCase().includes(q) || c.mr.toLowerCase().includes(q)
    );
  }, [cropSearch]);

  const cropDisplay = (c: (typeof CROP_OPTIONS)[number]) => {
    if (lang === 'hi') return `${c.hi} (${c.key})`;
    if (lang === 'mr') return `${c.mr} (${c.key})`;
    return c.key;
  };

  // Step 3 — Create account with real backend registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountErr(null);

    if (name.trim().length < 2) {
      setAccountErr(t('onboarding.account.errName', 'Please enter your full name (at least 2 characters).'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAccountErr(t('onboarding.account.errEmail', 'Please enter a valid email address.'));
      return;
    }
    if (password.length < 8) {
      setAccountErr(t('onboarding.account.errPassword', 'Password must be at least 8 characters.'));
      return;
    }
    if (password !== confirmPassword) {
      setAccountErr(t('onboarding.account.errConfirm', 'Passwords do not match.'));
      return;
    }

    setAccountBusy(true);
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          language: lang,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: User;
        maskedEmail?: string;
        verificationSent?: boolean;
        emailDeliveryAvailable?: boolean;
        emailVerificationNote?: string;
        verificationError?: string;
        verificationChallengeToken?: string;
        cooldownSeconds?: number;
        devOtp?: string;
        isProfileComplete?: boolean;
      };

      if (!res.ok) {
        const classified = classifyUserError(null, {
          status: res.status,
          context: 'register',
          serverMessage: data.error,
          serverCode: data.code,
        });
        setAccountErr(classified.message);
        return;
      }

      // Immediately clear plaintext passwords from memory after registration succeeds
      setPassword('');
      setConfirmPassword('');

      if (data.accessToken && data.user) {
        dispatch(
          setSession({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            user: data.user,
            isProfileComplete: data.isProfileComplete,
          })
        );
      } else if (data.user) {
        dispatch(setUserState(data.user));
      }

      setMaskedEmail(data.maskedEmail || email.trim());
      setChallengeToken(data.verificationChallengeToken || null);
      setVerificationSent(Boolean(data.verificationSent));
      setEmailDeliveryAvailable(data.emailDeliveryAvailable !== false);
      setEmailUnavailableReason(data.emailVerificationNote || data.verificationError || null);
      setDevOtp(data.devOtp || null);
      if (data.verificationSent && data.cooldownSeconds) setResendCooldown(data.cooldownSeconds);
      setVerifyErr(null);
      setVerifyErrCode(null);
      setStep(4);
    } catch (err) {
      setAccountErr(classifyUserError(err, { context: 'register' }).message);
    } finally {
      setAccountBusy(false);
    }
  };

  // Step 4 — Verify email OTP
  const handleVerifyEmail = async (code: string) => {
    setVerifyBusy(true);
    setVerifyErr(null);
    setVerifyErrCode(null);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/verify-email-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), otp: code, challengeToken: challengeToken || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        accessToken?: string;
        refreshToken?: string;
        user?: User;
        isProfileComplete?: boolean;
      };
      if (!res.ok) {
        const classified = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: data.error,
          serverCode: data.code,
        });
        setVerifyErr(classified.message);
        setVerifyErrCode(classified.code);
        return;
      }

      if (data.accessToken && data.user) {
        dispatch(
          setSession({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            user: data.user,
            isProfileComplete: data.isProfileComplete,
          })
        );
      }
      setDevOtp(null);
      setStep(5);
    } catch (err) {
      const classified = classifyUserError(err, { context: 'otp' });
      setVerifyErr(classified.message);
      setVerifyErrCode(classified.code);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendEmailOtp = async () => {
    setVerifyBusy(true);
    setVerifyErr(null);
    setVerifyErrCode(null);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/send-email-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), challengeToken: challengeToken || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        verificationSent?: boolean;
        cooldownSeconds?: number;
        devOtp?: string;
      };
      if (!res.ok) {
        const classified = classifyUserError(null, {
          status: res.status,
          context: 'otp',
          serverMessage: data.error,
          serverCode: data.code,
        });
        setVerifyErr(classified.message);
        setVerifyErrCode(classified.code);
        return;
      }
      setVerificationSent(Boolean(data.verificationSent));
      setResendCooldown(data.cooldownSeconds || 60);
      setDevOtp(data.devOtp || null);
    } catch (err) {
      const classified = classifyUserError(err, { context: 'otp' });
      setVerifyErr(classified.message);
      setVerifyErrCode(classified.code);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleChangeEmail = async (newEmailVal: string): Promise<boolean> => {
    setVerifyErr(null);
    setVerifyErrCode(null);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const res = await fetchWithTimeout(`${API_BASE_URL}/auth/change-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ newEmail: newEmailVal, challengeToken: challengeToken || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        email?: string;
        maskedEmail?: string;
        verificationSent?: boolean;
        verificationChallengeToken?: string;
        cooldownSeconds?: number;
        devOtp?: string;
        user?: User;
      };
      if (!res.ok) {
        setVerifyErr(
          classifyUserError(null, { status: res.status, context: 'register', serverMessage: data.error, serverCode: data.code }).message
        );
        return false;
      }
      setEmail(data.email || newEmailVal);
      setMaskedEmail(data.maskedEmail || newEmailVal);
      setVerificationSent(Boolean(data.verificationSent));
      setChallengeToken(data.verificationChallengeToken || null);
      setResendCooldown(data.verificationSent ? data.cooldownSeconds || 60 : 0);
      setDevOtp(data.devOtp || null);
      if (data.user) dispatch(setUserState(data.user));
      return true;
    } catch (err) {
      setVerifyErr(classifyUserError(err, { context: 'otp' }).message);
      return false;
    }
  };

  // Step 5 — Explicit permission-in-context GPS button
  const handleUseLocation = async () => {
    setLocBusy(true);
    setLocMsg(null);
    const result = await nativeLocation.getCurrentPosition();
    setLocBusy(false);
    if ('error' in result) {
      setLocMsg(
        result.denied
          ? t('onboarding.farm.locationDenied', 'Location permission denied. You can enter your details manually.')
          : result.error
      );
      return;
    }
    setLatitude(Number(result.latitude.toFixed(6)));
    setLongitude(Number(result.longitude.toFixed(6)));
    setLocMsg(`${t('onboarding.farm.locationFound', 'Location saved')} (${result.latitude.toFixed(3)}, ${result.longitude.toFixed(3)})`);
  };

  // Step 5 — Save real farm record (optional fields may be skipped!)
  const handleSaveFarm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFarmErr(null);

    if (!isAuthenticated) {
      // Unauthenticated user skipped ahead; advance cleanly without faking DB save
      setStep(6);
      return;
    }

    const hasAnyData = Boolean(farmName.trim() || district.trim() || village.trim() || mainCrop || farmArea);
    if (!hasAnyData) {
      setStep(6);
      return;
    }

    setFarmBusy(true);
    try {
      const areaNum = farmArea ? Number(farmArea) : null;
      const label = [village.trim(), district.trim(), state].filter(Boolean).join(', ');

      // Update user profile location/language too
      await fetchApi('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          state: state || undefined,
          district: district.trim() || undefined,
          village: village.trim() || undefined,
          mainCrops: mainCrop || undefined,
          farmSize: areaNum && Number.isFinite(areaNum) ? areaNum : undefined,
          areaUnit,
          language: lang,
        }),
      }).catch(() => {});

      const created = (await fetchApi('/farms', {
        method: 'POST',
        body: JSON.stringify({
          name: farmName.trim() || `${mainCrop || 'My'} Farm`,
          cropType: mainCrop || null,
          area: areaNum && Number.isFinite(areaNum) ? areaNum : null,
          areaUnit,
          locationLabel: label || null,
          latitude,
          longitude,
        }),
      })) as SavedFarmSummary;

      setSavedFarm(created);
      if (farmArea) setManualAreaInput(farmArea);
      void fetchApi('/auth/onboarding', { method: 'PUT', body: JSON.stringify({ step: 6, language: lang }) }).catch(() => {});
      setStep(6);
    } catch (err) {
      setFarmErr(classifyUserError(err, { context: 'general' }).message);
    } finally {
      setFarmBusy(false);
    }
  };

  // Step 6 — Boundary actions
  const handleDrawSatellite = async () => {
    if (isAuthenticated) {
      await fetchApi('/auth/onboarding', { method: 'PUT', body: JSON.stringify({ completed: true, language: lang }) }).catch(() => {});
    }
    await nativePrefs.set('satyam_onboarding_done', '1');
    await nativePrefs.remove(STORAGE_KEY);
    router.push('/dashboard/farms?onboarding=boundary');
  };

  const handleSaveManualArea = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(manualAreaInput);
    if (!Number.isFinite(num) || num <= 0) return;
    setFarmArea(String(num));
    if (isAuthenticated && savedFarm?.id) {
      setBoundaryBusy(true);
      try {
        const updated = (await fetchApi(`/farms/${savedFarm.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ area: num, areaUnit }),
        })) as SavedFarmSummary;
        setSavedFarm(updated);
      } catch {
        // non-fatal; keep local area
      } finally {
        setBoundaryBusy(false);
      }
    } else if (isAuthenticated && !savedFarm?.id) {
      setBoundaryBusy(true);
      try {
        const created = (await fetchApi('/farms', {
          method: 'POST',
          body: JSON.stringify({
            name: farmName.trim() || 'My Farm',
            cropType: mainCrop || null,
            area: num,
            areaUnit,
            locationLabel: [village.trim(), district.trim(), state].filter(Boolean).join(', ') || null,
            latitude,
            longitude,
          }),
        })) as SavedFarmSummary;
        setSavedFarm(created);
      } catch {
        // non-fatal
      } finally {
        setBoundaryBusy(false);
      }
    }
    setStep(7);
  };

  // Step 7 — Complete onboarding & enter dashboard
  const handleOpenDashboard = async () => {
    setFinishBusy(true);
    try {
      if (isAuthenticated) {
        const res = (await fetchApi('/auth/onboarding', {
          method: 'PUT',
          body: JSON.stringify({ completed: true, language: lang }),
        })) as { user?: User };
        if (res.user) dispatch(setUserState(res.user));
      }
    } catch {
      // still proceed cleanly even if momentarily offline
    }
    await nativePrefs.set('satyam_onboarding_done', '1');
    await nativePrefs.remove(STORAGE_KEY);
    setFinishBusy(false);
    router.replace(isAuthenticated ? '/dashboard' : '/login');
  };

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <div className="min-h-screen bg-[#F3F6F5] flex flex-col">
      {showIntro && <LaunchIntro onComplete={() => setShowIntro(false)} />}

      {/* Offline Banner */}
      {!online && (
        <div role="status" className="bg-[#7A4F07] text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t('errors.offline', 'You are offline. Connect to the internet and try again.')}</span>
        </div>
      )}

      {/* Top Progress Bar (Steps 2–7) */}
      {step > 1 && (
        <header className="sticky top-0 z-20 bg-[#F3F6F5]/95 backdrop-blur-sm border-b border-[#CAD8D4] px-4 py-3">
          <div className="max-w-lg mx-auto space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4D5C] min-h-[38px] px-2 -ml-2 rounded-lg hover:bg-[#EAF1EF] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('onboarding.back', 'Back')}
              </button>
              <span className="text-xs font-bold text-[#496168] tabular-nums">
                {t('onboarding.stepLabel', { current: step, total: TOTAL_STEPS, defaultValue: `Step ${step} of ${TOTAL_STEPS}` })}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#DCE7E4] overflow-hidden" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={TOTAL_STEPS}>
              <div
                className="h-full rounded-full bg-[#0E4D5C] transition-all duration-[220ms] ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </header>
      )}

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div key={step} className="w-full max-w-lg satyam-screen-enter">
          {/* SCREEN 1 — WELCOME */}
          {step === 1 && (
            <div className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-9 shadow-[0_12px_36px_-18px_rgba(14,77,92,0.18)] text-center space-y-6">
              <div className="flex flex-col items-center gap-3">
                <SatyamLogo variant="stacked" size={118} href={null} priority />
              </div>

              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D3B46] tracking-tight">
                  {t('onboarding.welcome.headline', 'Your farm, connected.')}
                </h1>
                <p className="text-sm sm:text-base text-[#496168] leading-relaxed max-w-sm mx-auto">
                  {t('onboarding.welcome.subtitle', 'Manage your crops, farm records and daily farming tasks in one place.')}
                </p>
              </div>

              {/* Language selector: English | हिंदी | मराठी */}
              <div
                role="group"
                aria-label="Language selector"
                className="inline-flex items-center flex-wrap justify-center gap-1 rounded-xl bg-[#EAF1EF] border border-[#CAD8D4] p-1"
              >
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिंदी' },
                    { code: 'mr', label: 'मराठी' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={lang === item.code}
                    onClick={() => applyLanguage(item.code)}
                    className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-[180ms] ease-out cursor-pointer ${
                      lang === item.code ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259] hover:bg-white/70'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <DSButton size="lg" className="w-full min-h-[50px]" onClick={() => setStep(2)}>
                  {t('onboarding.welcome.getStarted', 'Get started')}
                  <ArrowRight className="w-4 h-4" />
                </DSButton>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center w-full min-h-[48px] rounded-[10px] border border-[#9CB3AD] bg-white text-sm font-semibold text-[#0E4D5C] hover:bg-[#EAF1EF] transition-colors duration-[120ms]"
                >
                  {t('onboarding.welcome.signIn', 'Sign in')}
                </Link>
              </div>
            </div>
          )}

          {/* SCREEN 2 — CHOOSE LANGUAGE */}
          {step === 2 && (
            <div className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.language.heading', 'Choose your language')}
                </h1>
                <p className="text-sm text-[#496168]">
                  {t('onboarding.language.subtitle', 'Select the language you are most comfortable reading.')}
                </p>
              </div>

              <div className="space-y-3">
                {(
                  [
                    { code: 'en', title: 'English', sub: 'Continue in English' },
                    { code: 'hi', title: 'हिंदी', sub: 'हिन्दी में आगे बढ़ें' },
                    { code: 'mr', title: 'मराठी', sub: 'मराठीत पुढे जा' },
                  ] as const
                ).map((item) => {
                  const selected = lang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => applyLanguage(item.code)}
                      className={`w-full min-h-[76px] p-4 rounded-2xl flex items-center justify-between gap-3 text-left satyam-card-press cursor-pointer ${
                        selected
                          ? 'bg-[#F0F7F6] border-2 border-[#0E4D5C]'
                          : 'bg-white border border-[#CAD8D4] hover:border-[#9CB3AD]'
                      }`}
                    >
                      <div>
                        <p className="text-lg font-extrabold text-[#172D32]">{item.title}</p>
                        <p className="text-xs text-[#496168] mt-0.5">{item.sub}</p>
                      </div>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-[180ms] ${
                          selected ? 'bg-[#0E4D5C] text-white' : 'border-2 border-[#9CB3AD] bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {selected && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <DSButton size="lg" className="w-full min-h-[50px]" onClick={() => setStep(isAuthenticated ? 5 : 3)}>
                {t('onboarding.continue', 'Continue')}
                <ArrowRight className="w-4 h-4" />
              </DSButton>
            </div>
          )}

          {/* SCREEN 3 — ACCOUNT */}
          {step === 3 && (
            <form
              onSubmit={handleRegisterSubmit}
              className="bg-white border border-[#CAD8D4] rounded-3xl p-5 sm:p-8 shadow-sm space-y-3"
            >
              <div className="space-y-1 mb-2">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.account.heading', 'Create your farmer account')}
                </h1>
                <p className="text-sm text-[#496168]">
                  {t('onboarding.account.subtitle', 'Use your email address and a strong password to keep your farm records safe.')}
                </p>
              </div>

              {accountErr && <ErrorBanner message={accountErr} />}

              <div>
                <Label htmlFor="ob-name" required>{t('onboarding.account.fullName', 'Full name')}</Label>
                <Input
                  id="ob-name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('onboarding.account.fullNamePlaceholder', 'Enter your full name')}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-email" required>{t('onboarding.account.email', 'Email address')}</Label>
                <Input
                  id="ob-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('onboarding.account.emailPlaceholder', 'name@example.com')}
                  required
                />
              </div>

              <div>
                <Label htmlFor="ob-password" required>{t('onboarding.account.password', 'Password')}</Label>
                <div className="relative">
                  <Input
                    id="ob-password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('onboarding.account.passwordPlaceholder', 'At least 8 characters')}
                    className="pr-11"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPw ? t('onboarding.account.hidePassword', 'Hide password') : t('onboarding.account.showPassword', 'Show password')}
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#536B72] hover:text-[#172D32] cursor-pointer"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="ob-confirm" required>{t('onboarding.account.confirmPassword', 'Confirm password')}</Label>
                <Input
                  id="ob-confirm"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('onboarding.account.confirmPasswordPlaceholder', 'Re-enter your password')}
                  required
                />
              </div>

              <ul className="space-y-1 text-xs text-[#496168] bg-[#F3F6F5] border border-[#CAD8D4] rounded-xl p-3">
                <li className={`flex items-center gap-2 ${password.length >= 8 ? 'text-[#237A3B] font-semibold' : ''}`}>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {t('onboarding.account.reqLength', 'At least 8 characters')}
                </li>
                <li className={`flex items-center gap-2 ${password.length > 0 && password === confirmPassword ? 'text-[#237A3B] font-semibold' : ''}`}>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {t('onboarding.account.reqMatch', 'Passwords match')}
                </li>
              </ul>

              <DSButton type="submit" size="lg" loading={accountBusy} className="w-full min-h-[50px]">
                {t('onboarding.continue', 'Continue')}
                <ArrowRight className="w-4 h-4" />
              </DSButton>

              <p className="text-center text-[11px] text-[#536B72] pt-1">
                <Link href="/privacy" className="underline hover:text-[#0E4D5C]">{t('navbar.privacy', 'Privacy Policy')}</Link>
                {' · '}
                <Link href="/terms" className="underline hover:text-[#0E4D5C]">{t('navbar.terms', 'Terms of Use')}</Link>
                {' · '}
                <Link href="/login" className="font-semibold text-[#0E4D5C] hover:underline">{t('onboarding.welcome.signIn', 'Sign in')}</Link>
              </p>
            </form>
          )}

          {/* SCREEN 4 — EMAIL VERIFICATION */}
          {step === 4 && (
            <div className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="space-y-1 text-center">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.verify.heading', 'Check your email')}
                </h1>
              </div>

              <EmailOtpInput
                maskedEmail={maskedEmail || email}
                verificationSent={verificationSent}
                emailDeliveryAvailable={emailDeliveryAvailable}
                unavailableReason={emailUnavailableReason}
                resendCooldown={resendCooldown}
                isLoading={verifyBusy}
                error={verifyErr}
                errorCode={verifyErrCode}
                devOtp={devOtp}
                onVerify={handleVerifyEmail}
                onResend={handleResendEmailOtp}
                onChangeEmail={handleChangeEmail}
                onContinueUnverified={isAuthenticated ? () => setStep(5) : undefined}
              />

              {!emailDeliveryAvailable && (
                <p className="text-[11px] text-[#536B72] text-center leading-relaxed">
                  {t('onboarding.verify.unverifiedNote', 'Your email address will stay marked unverified until a real code is verified.')}
                </p>
              )}
            </div>
          )}

          {/* SCREEN 5 — FARM INFORMATION */}
          {step === 5 && (
            <form
              onSubmit={handleSaveFarm}
              className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
            >
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.farm.heading', 'Tell us about your farm')}
                </h1>
                <p className="text-sm text-[#496168]">
                  {t('onboarding.farm.subtitle', 'Share basic plot details so weather and reminders stay relevant. Optional fields can be skipped.')}
                </p>
              </div>

              {farmErr && <ErrorBanner message={farmErr} />}

              <div>
                <Label htmlFor="ob-farm-name">{t('onboarding.farm.farmName', 'Farm name')}</Label>
                <Input
                  id="ob-farm-name"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder={t('onboarding.farm.farmNamePlaceholder', 'e.g., East Field Plot')}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-[#EAF1EF] border border-[#CAD8D4] p-3">
                <div className="flex items-center gap-2 text-xs text-[#172D32]">
                  <MapPin className="w-4 h-4 text-[#0E4D5C] shrink-0" />
                  <span>{locMsg || t('onboarding.farm.useLocation', 'Use my location')}</span>
                </div>
                <DSButton type="button" variant="secondary" size="sm" loading={locBusy} onClick={() => void handleUseLocation()}>
                  <Navigation className="w-3.5 h-3.5" />
                  {locBusy ? t('onboarding.farm.locating', 'Getting GPS...') : t('onboarding.farm.useLocation', 'Use my location')}
                </DSButton>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ob-state">{t('onboarding.farm.state', 'State')}</Label>
                  <Select id="ob-state" value={state} onChange={(e) => setState(e.target.value)}>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="ob-district">{t('onboarding.farm.district', 'District')}</Label>
                  <Input id="ob-district" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" />
                </div>
              </div>

              <div>
                <Label htmlFor="ob-village">{t('onboarding.farm.village', 'Village')}</Label>
                <Input id="ob-village" value={village} onChange={(e) => setVillage(e.target.value)} placeholder="Village" />
              </div>

              {/* Searchable crop selection */}
              <div className="space-y-2">
                <Label htmlFor="ob-crop-search">{t('onboarding.farm.mainCrop', 'Main crop')}</Label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="ob-crop-search"
                    value={cropSearch}
                    onChange={(e) => setCropSearch(e.target.value)}
                    placeholder={t('onboarding.farm.cropSearchPlaceholder', 'Search crop...')}
                    className="pl-9"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]">
                  {filteredCrops.map((c) => {
                    const active = mainCrop === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMainCrop(active ? '' : c.key)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-all duration-[180ms] ease-out cursor-pointer ${
                          active
                            ? 'bg-[#0E4D5C] text-white border border-[#0E4D5C]'
                            : 'bg-white text-[#172D32] border border-[#CAD8D4] hover:border-[#0E4D5C]'
                        }`}
                      >
                        {cropDisplay(c)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="ob-area">{t('onboarding.farm.farmArea', 'Farm area')}</Label>
                  <Input
                    id="ob-area"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={farmArea}
                    onChange={(e) => setFarmArea(e.target.value)}
                    placeholder="e.g. 2.5"
                  />
                </div>
                <div>
                  <Label htmlFor="ob-unit">{t('onboarding.farm.areaUnit', 'Area unit')}</Label>
                  <Select id="ob-unit" value={areaUnit} onChange={(e) => setAreaUnit(e.target.value as 'acres' | 'hectares' | 'guntha')}>
                    <option value="acres">{t('farms.units.acres', 'Acres')}</option>
                    <option value="hectares">{t('farms.units.hectares', 'Hectares')}</option>
                    <option value="guntha">{t('farms.units.guntha', 'Guntha')}</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <DSButton type="submit" size="lg" loading={farmBusy} className="w-full min-h-[50px]">
                  {farmBusy ? t('onboarding.farm.saving', 'Saving farm...') : t('onboarding.continue', 'Continue')}
                  <ArrowRight className="w-4 h-4" />
                </DSButton>
                <button
                  type="button"
                  onClick={() => setStep(6)}
                  className="w-full min-h-[42px] text-xs font-semibold text-[#496168] hover:text-[#0E4D5C] cursor-pointer"
                >
                  {t('onboarding.farm.skipFarm', 'Skip for now')}
                </button>
              </div>
            </form>
          )}

          {/* SCREEN 6 — FIRST FARM SETUP (BOUNDARY) */}
          {step === 6 && (
            <div className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.boundary.heading', 'Add your farm boundary')}
                </h1>
                <p className="text-sm text-[#496168] leading-relaxed">
                  {t(
                    'onboarding.boundary.subtitle',
                    'Drawing your field outline helps measure area accurately and place satellite weather directly on your plot.'
                  )}
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void handleDrawSatellite()}
                  className="w-full p-4 rounded-2xl border-2 border-[#0E4D5C] bg-[#F0F7F6] text-left flex items-start gap-3.5 satyam-card-press cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#0E4D5C] text-white flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-[#172D32]">
                      {t('onboarding.boundary.drawSatellite', 'Draw on satellite map')}
                    </span>
                    <span className="block text-xs text-[#496168] mt-0.5 leading-relaxed">
                      {t('onboarding.boundary.drawSatelliteDesc', 'Open the map editor to mark your field corners on satellite imagery.')}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualArea((v) => !v)}
                  className="w-full p-4 rounded-2xl border border-[#CAD8D4] hover:border-[#0E4D5C] bg-white text-left flex items-start gap-3.5 satyam-card-press cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#EAF1EF] text-[#0E4D5C] flex items-center justify-center shrink-0">
                    <Edit3 className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-[#172D32]">
                      {t('onboarding.boundary.enterManual', 'Enter area manually')}
                    </span>
                    <span className="block text-xs text-[#496168] mt-0.5 leading-relaxed">
                      {t('onboarding.boundary.enterManualDesc', 'Type your approximate farm area and continue right away.')}
                    </span>
                  </span>
                </button>

                {showManualArea && (
                  <form onSubmit={handleSaveManualArea} className="rounded-xl bg-[#F3F6F5] border border-[#CAD8D4] p-4 space-y-3">
                    <Label htmlFor="ob-manual-area">{t('onboarding.boundary.manualAreaLabel', 'Approximate farm area')}</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        id="ob-manual-area"
                        type="number"
                        step="0.01"
                        min="0.01"
                        inputMode="decimal"
                        value={manualAreaInput}
                        onChange={(e) => setManualAreaInput(e.target.value)}
                        placeholder="e.g. 2.5"
                        required
                      />
                      <Select value={areaUnit} onChange={(e) => setAreaUnit(e.target.value as 'acres' | 'hectares' | 'guntha')}>
                        <option value="acres">{t('farms.units.acres', 'Acres')}</option>
                        <option value="hectares">{t('farms.units.hectares', 'Hectares')}</option>
                        <option value="guntha">{t('farms.units.guntha', 'Guntha')}</option>
                      </Select>
                    </div>
                    <DSButton type="submit" size="md" loading={boundaryBusy} className="w-full">
                      {t('onboarding.continue', 'Continue')}
                    </DSButton>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => setStep(7)}
                  className="w-full p-4 rounded-2xl border border-[#CAD8D4] hover:border-[#0E4D5C] bg-white text-left flex items-start gap-3.5 satyam-card-press cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#EAF1EF] text-[#496168] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-[#172D32]">
                      {t('onboarding.boundary.doLater', 'Do this later')}
                    </span>
                    <span className="block text-xs text-[#496168] mt-0.5 leading-relaxed">
                      {t('onboarding.boundary.doLaterDesc', 'Go straight to finish setup and draw the boundary whenever convenient.')}
                    </span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 7 — READY */}
          {step === 7 && (
            <div className="bg-white border border-[#CAD8D4] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF7ED] border border-[#B7DFC0] text-[#237A3B] flex items-center justify-center mx-auto">
                <Sprout className="w-7 h-7" />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold text-[#0D3B46]">
                  {t('onboarding.ready.heading', 'Your farm workspace is ready')}
                </h1>
                <p className="text-sm text-[#496168]">
                  {t('onboarding.ready.subtitle', 'Open your dashboard to manage your farm and get started.')}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F3F6F5] border border-[#CAD8D4] p-4 text-left space-y-2.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-[#496168]">
                  {t('onboarding.ready.savedSummary', 'Saved farm details')}
                </p>
                {savedFarm ? (
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#496168]">{t('onboarding.farm.farmName', 'Farm name')}</dt>
                      <dd className="font-bold text-[#172D32] text-right">{savedFarm.name}</dd>
                    </div>
                    {savedFarm.cropType && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#496168]">{t('onboarding.ready.cropLabel', 'Main crop')}</dt>
                        <dd className="font-bold text-[#172D32] text-right">{savedFarm.cropType}</dd>
                      </div>
                    )}
                    {savedFarm.area != null && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#496168]">{t('onboarding.ready.areaLabel', 'Area')}</dt>
                        <dd className="font-bold text-[#172D32] text-right tabular-nums">
                          {savedFarm.area} {savedFarm.areaUnit || areaUnit}
                        </dd>
                      </div>
                    )}
                    {savedFarm.locationLabel && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#496168]">{t('onboarding.ready.locationLabel', 'Location')}</dt>
                        <dd className="font-bold text-[#172D32] text-right">{savedFarm.locationLabel}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-xs text-[#496168]">
                    {t('onboarding.ready.noFarmYet', 'No farm added yet. You can add your first farm anytime from the Farms tab.')}
                  </p>
                )}

                {user?.email && (
                  <div className="pt-2.5 border-t border-[#CAD8D4] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#496168] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {t('onboarding.ready.emailStatusLabel', 'Email status')}
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                        user.emailVerified
                          ? 'bg-[#EAF7ED] text-[#237A3B]'
                          : 'bg-[#FBF3DE] text-[#7A4F07]'
                      }`}
                    >
                      {user.emailVerified
                        ? t('onboarding.ready.verified', 'Verified')
                        : t('onboarding.ready.unverified', 'Pending verification')}
                    </span>
                  </div>
                )}
              </div>

              <DSButton size="lg" loading={finishBusy} onClick={() => void handleOpenDashboard()} className="w-full min-h-[50px]">
                {t('onboarding.ready.openDashboard', 'Open dashboard')}
                <ArrowRight className="w-4 h-4" />
              </DSButton>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
