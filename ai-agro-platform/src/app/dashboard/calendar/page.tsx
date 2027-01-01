'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  Trash2,
  Edit3,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  List,
  Grid,
  Clock,
  Mic,
  AlertTriangle,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { apiService } from '@/services/apiService';
import { offlineService } from '@/services/offlineService';
import { nativeNotifications } from '@/lib/native/platform';
import { useAppSelector } from '@/store/hooks';
import { useCalendarAI } from '@/hooks/useLiveFeeds';
import { useFarmerContext } from '@/components/dashboard/FarmerContext';
import { VoiceInput } from '@/components/ui/VoiceInput';
import {
  PageHeader,
  DSCard,
  DSCardHeader,
  DSCardContent,
  DSButton,
  Badge,
  Input,
  Label,
  Select,
  Textarea,
  Modal,
  ConfirmDialog,
  EmptyState,
  InfoBanner,
  ErrorBanner,
  useToast,
} from '@/components/ui/primitives';

interface CalendarEvent {
  id: string;
  title: string;
  farmId?: string | null;
  crop?: string | null;
  activityType: string;
  description?: string | null;
  startAt: string;
  status: 'pending' | 'completed' | 'cancelled';
  isAiSuggested?: boolean;
  recurrence?: string | null;
  farm?: { id: string; name: string } | null;
}

const ACTIVITY_TYPES = [
  { value: 'sowing', label: 'Sowing' },
  { value: 'irrigation', label: 'Irrigation' },
  { value: 'soil_test', label: 'Soil Testing' },
  { value: 'fertilizer', label: 'Fertilizer' },
  { value: 'inspection', label: 'Crop Inspection' },
  { value: 'harvest', label: 'Harvest' },
  { value: 'other', label: 'Other Task' },
];

export default function SmartCalendarPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAppSelector((s) => s.auth);
  const { farms, selectedFarmId } = useFarmerContext();
  const { notify } = useToast();
  const { data: suggestion, loading: genLoading, error: genError, generateCalendar } = useCalendarAI();
  const activeLang = (i18n.language || user?.language || 'en').slice(0, 2);

  const [view, setView] = useState<'month' | 'week' | 'agenda'>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterFarm, setFilterFarm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCrop, setFilterCrop] = useState('');

  // Voice-to-Calendar review state (never silently saves uncertain speech!)
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voiceParsing, setVoiceParsing] = useState(false);
  const [voicePreview, setVoicePreview] = useState<{
    title: string;
    activityType: string;
    date: string;
    time: string;
    farmId: string;
    crop: string;
    notes: string;
    confidence: number;
    clarificationQuestions: string[];
    possibleDuplicates: Array<{ id: string; title: string; startAt: string }>;
  } | null>(null);

  // CRUD Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    farmId: '',
    crop: '',
    activityType: 'irrigation',
    startAt: new Date().toISOString().slice(0, 10),
    time: '08:00',
    description: '',
    recurrence: 'none',
    isAiSuggested: false,
    source: 'manual',
  });

  const handleParseVoice = async (rawTranscript: string) => {
    const cleaned = rawTranscript.trim();
    if (!cleaned) return;
    setVoiceText(cleaned);
    setVoiceParsing(true);
    try {
      const res = (await apiService.parseVoiceCalendarTask(cleaned, activeLang)) as {
        preview: {
          title: string;
          activityType: string;
          date: string;
          time: string;
          farmId: string | null;
          crop: string | null;
          notes: string;
          confidence: number;
          clarificationQuestions: string[];
        };
        possibleDuplicates: Array<{ id: string; title: string; startAt: string }>;
      };
      setVoicePreview({
        title: res.preview.title || cleaned.slice(0, 80),
        activityType: res.preview.activityType || 'other',
        date: res.preview.date || new Date().toISOString().slice(0, 10),
        time: res.preview.time || '08:00',
        farmId: res.preview.farmId || selectedFarmId || '',
        crop: res.preview.crop || '',
        notes: res.preview.notes || cleaned,
        confidence: res.preview.confidence ?? 0.5,
        clarificationQuestions: res.preview.clarificationQuestions || [],
        possibleDuplicates: res.possibleDuplicates || [],
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to parse voice task.', 'error');
    } finally {
      setVoiceParsing(false);
    }
  };

  const confirmVoiceSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voicePreview || !voicePreview.title.trim()) return;
    setSaving(true);
    const payload = {
      title: voicePreview.title.trim(),
      farmId: voicePreview.farmId || null,
      crop: voicePreview.crop.trim() || null,
      activityType: voicePreview.activityType,
      description: voicePreview.notes.trim() || null,
      startAt: new Date(`${voicePreview.date}T${voicePreview.time || '08:00'}:00+05:30`).toISOString(),
      allDay: false,
      source: 'voice',
      timezone: 'Asia/Kolkata',
    };
    try {
      if (!navigator.onLine && user?.id) {
        await offlineService.queueJsonMutation({
          userId: user.id,
          type: 'CALENDAR_EVENT',
          endpoint: '/calendar/events',
          label: `Voice task: ${payload.title}`,
          payload,
        });
        notify(t('offline.savedLocally', 'Saved locally — waiting to sync.'), 'warning');
      } else {
        const created = (await apiService.createCalendarEvent(payload)) as { event?: { id?: string } };
        if (created?.event?.id) {
          void nativeNotifications.scheduleTaskReminder({
            id: created.event.id,
            title: payload.title,
            body: payload.crop ? `${payload.activityType.replace('_', ' ')} · ${payload.crop}` : payload.activityType.replace('_', ' '),
            at: new Date(payload.startAt),
          });
        }
        notify('Voice task saved to your calendar.', 'success');
        await loadEvents();
      }
      setVoiceModalOpen(false);
      setVoicePreview(null);
      setVoiceText('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save voice task.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Smart Suggestions form (FIXED: sowingDate typo corrected!)
  const [aiOpen, setAiOpen] = useState(false);
  const [aiForm, setAiForm] = useState({
    crop: 'Wheat',
    sowingDate: new Date().toISOString().slice(0, 10),
    region: 'Maharashtra',
  });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await apiService.getCalendarEvents({
        farmId: filterFarm || undefined,
        activityType: filterType || undefined,
        crop: filterCrop || undefined,
      })) as { events: CalendarEvent[] };
      setEvents(res.events || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load calendar events.');
    } finally {
      setLoading(false);
    }
  }, [filterFarm, filterType, filterCrop]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openCreate = (defaultDate?: string, prefill?: Partial<typeof form>) => {
    setEditing(null);
    setForm({
      title: prefill?.title || '',
      farmId: prefill?.farmId || selectedFarmId || '',
      crop: prefill?.crop || '',
      activityType: prefill?.activityType || 'irrigation',
      startAt: defaultDate || new Date().toISOString().slice(0, 10),
      time: prefill?.time || '08:00',
      description: prefill?.description || '',
      recurrence: 'none',
      isAiSuggested: Boolean(prefill?.isAiSuggested),
      source: prefill?.source || (prefill?.isAiSuggested ? 'ai_suggested' : 'manual'),
    });
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    const dt = new Date(ev.startAt);
    setForm({
      title: ev.title,
      farmId: ev.farmId || '',
      crop: ev.crop || '',
      activityType: ev.activityType || 'other',
      startAt: dt.toISOString().slice(0, 10),
      time: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`,
      description: ev.description || '',
      recurrence: ev.recurrence || 'none',
      isAiSuggested: Boolean(ev.isAiSuggested),
      source: 'manual',
    });
    setModalOpen(true);
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        farmId: form.farmId || null,
        crop: form.crop || null,
        activityType: form.activityType,
        description: form.description || null,
        recurrence: form.recurrence,
        isAiSuggested: form.isAiSuggested,
        source: form.source,
        startAt: new Date(`${form.startAt}T${form.time || '08:00'}:00+05:30`).toISOString(),
        timezone: 'Asia/Kolkata',
      };
      if (editing) {
        await apiService.updateCalendarEvent(editing.id, payload);
        void nativeNotifications.scheduleTaskReminder({
          id: editing.id,
          title: payload.title,
          body: payload.crop ? `${payload.activityType.replace('_', ' ')} · ${payload.crop}` : payload.activityType.replace('_', ' '),
          at: new Date(payload.startAt),
        });
        notify('Task updated.', 'success');
      } else if (!navigator.onLine && user?.id) {
        await offlineService.queueJsonMutation({
          userId: user.id,
          type: 'CALENDAR_EVENT',
          endpoint: '/calendar/events',
          label: `Task: ${payload.title}`,
          payload,
        });
        notify(t('offline.savedLocally', 'Saved locally — waiting to sync.'), 'warning');
      } else {
        const created = (await apiService.createCalendarEvent(payload)) as { event?: { id?: string } };
        if (created?.event?.id) {
          void nativeNotifications.scheduleTaskReminder({
            id: created.event.id,
            title: payload.title,
            body: payload.crop ? `${payload.activityType.replace('_', ' ')} · ${payload.crop}` : payload.activityType.replace('_', ' '),
            at: new Date(payload.startAt),
          });
        }
        notify('Task saved to calendar.', 'success');
      }
      setModalOpen(false);
      loadEvents();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (ev: CalendarEvent) => {
    const next = ev.status === 'completed' ? 'pending' : 'completed';
    try {
      await apiService.updateCalendarEvent(ev.id, { status: next });
      if (next === 'completed') {
        void nativeNotifications.cancelTaskReminder(ev.id);
      }
      loadEvents();
    } catch {
      notify('Could not update status.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await apiService.deleteCalendarEvent(deleteId);
      void nativeNotifications.cancelTaskReminder(deleteId);
      notify('Event deleted.', 'success');
      loadEvents();
    } catch {
      notify('Failed to delete event.', 'error');
    } finally {
      setDeleteId(null);
    }
  };

  // Month grid calculation
  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ date: null, key: `pad-${i}` });
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(year, month, d);
      cells.push({ date: dt, key: dt.toISOString().slice(0, 10) });
    }
    return cells;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + i);
      return dt;
    });
  }, [cursor]);

  const eventsByDay = (dateKey: string) =>
    events.filter((e) => new Date(e.startAt).toISOString().slice(0, 10) === dateKey);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader
        breadcrumbs={[{ label: t('dashboard.nav.home', 'Home'), href: '/dashboard' }, { label: t('dashboard.nav.calendar', 'Calendar') }]}
        title={t('calendar.title', 'Smart Farming Calendar')}
        description={t('calendar.subtitle', 'Schedule irrigation, fertilizer, sowing, scouting, and harvest tasks — by typing or speaking in English, Hindi, or Marathi.')}
        actions={
          <>
            <DSButton variant="primary" size="sm" onClick={() => setVoiceModalOpen(true)}>
              <Mic className="w-4 h-4" /> {t('calendar.voiceTask', 'Voice Task')}
            </DSButton>
            <DSButton variant="secondary" size="sm" onClick={() => setAiOpen(true)}>
              <Sparkles className="w-4 h-4" /> {t('calendar.smartSuggestions', 'Smart Suggestions')}
            </DSButton>
            <DSButton variant="outline" size="sm" onClick={() => openCreate()}>
              <Plus className="w-4 h-4" /> {t('calendar.addEvent', 'Add Event')}
            </DSButton>
          </>
        }
      />

      {/* Toolbar & Filters */}
      <DSCard>
        <DSCardContent className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex p-1 rounded-xl bg-[#EDF3F2] border border-[#D5E0DE]">
              {([
                { id: 'month', label: 'Month', icon: Grid },
                { id: 'week', label: 'Week', icon: Clock },
                { id: 'agenda', label: 'Agenda', icon: List },
              ] as const).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setView(t.id)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer',
                      view === t.id ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 ml-2">
              <button
                type="button"
                aria-label="Previous period"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                className="p-2 rounded-lg border border-[#D5E0DE] hover:bg-[#EDF3F2] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-[#0D2026] min-w-[130px] text-center">
                {cursor.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                aria-label="Next period"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                className="p-2 rounded-lg border border-[#D5E0DE] hover:bg-[#EDF3F2] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Select aria-label="Filter by farm" value={filterFarm} onChange={(e) => setFilterFarm(e.target.value)}>
              <option value="">All farms</option>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
            <Select aria-label="Filter by activity type" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="">All activities</option>
              {ACTIVITY_TYPES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </Select>
            <Input aria-label="Filter by crop" value={filterCrop} onChange={(e) => setFilterCrop(e.target.value)} placeholder="Filter crop..." />
          </div>
        </DSCardContent>
      </DSCard>

      {error && <ErrorBanner message={error} onRetry={loadEvents} />}

      {/* Calendar Views */}
      {view === 'month' && (
        <DSCard className="overflow-hidden">
          <div className="grid grid-cols-7 bg-[#EDF3F2] border-b border-[#D5E0DE] text-[11px] font-bold uppercase text-[#3B5259] text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[#E3ECEB]">
            {monthDays.map((cell) => {
              const items = cell.date ? eventsByDay(cell.key) : [];
              const isToday = cell.key === new Date().toISOString().slice(0, 10);
              return (
                <div
                  key={cell.key}
                  className={clsx(
                    'min-h-[92px] sm:min-h-[112px] p-1.5 sm:p-2 text-xs',
                    !cell.date ? 'bg-[#F7F9F7]' : 'bg-white hover:bg-[#F7F9F7]/60'
                  )}
                >
                  {cell.date && (
                    <>
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={clsx(
                            'w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums',
                            isToday ? 'bg-[#0E4D5C] text-white' : 'text-[#3B5259]'
                          )}
                        >
                          {cell.date.getDate()}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add event on ${cell.key}`}
                          onClick={() => openCreate(cell.key)}
                          className="text-[#536B72] hover:text-[#0E4D5C] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        {items.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => openEdit(ev)}
                            className={clsx(
                              'w-full text-left px-1.5 py-0.5 rounded text-[10px] font-semibold truncate cursor-pointer',
                              ev.status === 'completed'
                                ? 'bg-[#E6F1F3] text-[#237A3B] line-through'
                                : ev.isAiSuggested
                                  ? 'bg-[#EBF5FB] text-[#1D74A8]'
                                  : 'bg-[#FBF3DE] text-[#80560A]'
                            )}
                          >
                            {ev.title}
                          </button>
                        ))}
                        {items.length > 3 && <span className="text-[10px] text-[#536B72]">+{items.length - 3} more</span>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </DSCard>
      )}

      {view === 'week' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((dt) => {
            const key = dt.toISOString().slice(0, 10);
            const items = eventsByDay(key);
            return (
              <DSCard key={key} className="p-3 min-h-[180px] flex flex-col">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E3ECEB]">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#536B72] block">
                      {dt.toLocaleDateString('default', { weekday: 'short' })}
                    </span>
                    <span className="text-base font-bold text-[#0D2026] tabular-nums">{dt.getDate()}</span>
                  </div>
                  <button type="button" onClick={() => openCreate(key)} className="p-1 rounded hover:bg-[#E6F1F3] cursor-pointer">
                    <Plus className="w-4 h-4 text-[#0E4D5C]" />
                  </button>
                </div>
                <div className="space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-[#536B72] italic">No tasks</p>
                  ) : (
                    items.map((ev) => (
                      <div key={ev.id} onClick={() => openEdit(ev)} className="p-2 rounded-lg bg-[#F7F9F7] border border-[#D5E0DE] cursor-pointer text-xs">
                        <p className={clsx('font-semibold', ev.status === 'completed' && 'line-through text-[#536B72]')}>{ev.title}</p>
                        <p className="text-[10px] text-[#536B72] capitalize mt-0.5">{ev.activityType.replace('_', ' ')}</p>
                      </div>
                    ))
                  )}
                </div>
              </DSCard>
            );
          })}
        </div>
      )}

      {view === 'agenda' && (
        <DSCard>
          <DSCardHeader>
            <h2 className="text-base font-bold text-[#0D2026]">Agenda ({events.length})</h2>
          </DSCardHeader>
          <DSCardContent>
            {loading ? (
              <p className="text-sm text-[#536B72] py-8 text-center">Loading events...</p>
            ) : events.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="w-5 h-5" />}
                title="No tasks scheduled"
                description="Create a task manually or review AI crop-stage suggestions."
                action={<DSButton size="sm" onClick={() => openCreate()}>Create First Task</DSButton>}
              />
            ) : (
              <ul className="divide-y divide-[#E3ECEB]">
                {events.map((ev) => (
                  <li key={ev.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(ev)}
                        aria-label={`Toggle ${ev.title}`}
                        className={clsx(
                          'mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer',
                          ev.status === 'completed' ? 'bg-[#0E4D5C] border-[#0E4D5C] text-white' : 'border-[#B7C8C5]'
                        )}
                      >
                        {ev.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </button>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={clsx('text-sm font-semibold text-[#0D2026]', ev.status === 'completed' && 'line-through text-[#536B72]')}>
                            {ev.title}
                          </span>
                          <Badge tone="neutral">{ev.activityType.replace('_', ' ')}</Badge>
                          {ev.isAiSuggested && <Badge tone="info">Saved from AI Suggestion</Badge>}
                        </div>
                        <p className="text-xs text-[#536B72] mt-0.5">
                          {new Date(ev.startAt).toLocaleDateString()}
                          {ev.crop ? ` · ${ev.crop}` : ''}
                          {ev.farm?.name ? ` · ${ev.farm.name}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <DSButton size="sm" variant="ghost" onClick={() => openEdit(ev)}><Edit3 className="w-3.5 h-3.5" /></DSButton>
                      <DSButton size="sm" variant="ghost" onClick={() => setDeleteId(ev.id)} className="text-[#B42318]"><Trash2 className="w-3.5 h-3.5" /></DSButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DSCardContent>
        </DSCard>
      )}

      {/* Event CRUD Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Farm Task' : 'New Farm Task'}>
        <form onSubmit={saveEvent} className="space-y-4">
          <div>
            <Label htmlFor="ev-title" required>Task Title</Label>
            <Input id="ev-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Basal NPK application" required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ev-type">Activity Type</Label>
              <Select id="ev-type" value={form.activityType} onChange={(e) => setForm({ ...form, activityType: e.target.value })}>
                {ACTIVITY_TYPES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="ev-date" required>Date</Label>
              <Input id="ev-date" type="date" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} required />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ev-farm">Farm Plot</Label>
              <Select id="ev-farm" value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })}>
                <option value="">All / Unlinked</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="ev-crop">Crop</Label>
              <Input id="ev-crop" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} placeholder="e.g. Wheat" />
            </div>
          </div>
          <div>
            <Label htmlFor="ev-desc">Notes</Label>
            <Textarea id="ev-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <DSButton variant="outline" onClick={() => setModalOpen(false)}>Cancel</DSButton>
            <DSButton type="submit" loading={saving}>{editing ? 'Save Changes' : 'Save Event'}</DSButton>
          </div>
        </form>
      </Modal>

      {/* AI Smart Suggestions Modal */}
      <Modal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="Smart Crop-Stage Suggestions"
        description="Generate suggested activities to review and edit before saving into your calendar."
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generateCalendar(aiForm).catch(() => {});
          }}
          className="grid sm:grid-cols-4 gap-3 mb-5"
        >
          <Input aria-label="Crop" value={aiForm.crop} onChange={(e) => setAiForm({ ...aiForm, crop: e.target.value })} placeholder="Crop" required />
          <Input aria-label="Sowing date" type="date" value={aiForm.sowingDate} onChange={(e) => setAiForm({ ...aiForm, sowingDate: e.target.value })} required />
          <Input aria-label="Region" value={aiForm.region} onChange={(e) => setAiForm({ ...aiForm, region: e.target.value })} placeholder="Region/State" required />
          <DSButton type="submit" loading={genLoading}>Generate</DSButton>
        </form>

        {genError && <ErrorBanner message={genError.message} className="mb-4" />}

        {suggestion && (
          <div className="space-y-4">
            <InfoBanner tone="info">
              <strong>Suggestion Only:</strong> {suggestion.disclaimer || 'Review and adjust dates for your local soil and weather before saving.'}
            </InfoBanner>
            <div className="text-sm font-bold text-[#0E4D5C]">
              {suggestion.cropName} · Est. {suggestion.estimatedDuration} · Harvest: {suggestion.harvestDateWindow}
            </div>
            <div className="space-y-3">
              {suggestion.phases?.map((phase, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-[#D5E0DE] bg-[#F7F9F7]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge tone="info">Suggested Phase</Badge>
                      <h3 className="text-sm font-bold text-[#0D2026] mt-1">{phase.phaseName}</h3>
                      <p className="text-xs text-[#536B72]">{phase.timeframe}</p>
                    </div>
                    <DSButton
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAiOpen(false);
                        openCreate(aiForm.sowingDate, {
                          title: `${aiForm.crop}: ${phase.phaseName}`,
                          crop: aiForm.crop,
                          description: `${phase.description || ''}\n${(phase.keyTasks || []).map((t) => `- ${t}`).join('\n')}`,
                          activityType: idx === 0 ? 'sowing' : idx === (suggestion.phases?.length || 1) - 1 ? 'harvest' : 'inspection',
                          isAiSuggested: true,
                        });
                      }}
                    >
                      Review & Save
                    </DSButton>
                  </div>
                  <p className="text-xs text-[#3B5259] mt-2">{phase.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Voice-Enabled Task Modal (Always editable preview before saving!) */}
      <Modal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        title={t('calendar.voicePreviewTitle', 'Review Voice Task Before Saving')}
        description="Speak or type in English, हिन्दी, or मराठी (e.g. 'Add irrigation tomorrow at 8 AM'). Review the extracted fields before confirming."
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <VoiceInput
              language={activeLang}
              onResult={(txt) => void handleParseVoice(txt)}
              onErrorMessage={(msg) => notify(msg, 'warning')}
            />
            <Input
              aria-label="Spoken or typed task sentence"
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder="कल सुबह आठ बजे सिंचाई का काम जोड़ो / उद्या सकाळी आठ वाजता पाणी..."
              className="flex-1"
            />
            <DSButton
              variant="secondary"
              loading={voiceParsing}
              onClick={() => void handleParseVoice(voiceText)}
              disabled={!voiceText.trim()}
            >
              Parse
            </DSButton>
          </div>

          {voicePreview && (
            <form onSubmit={confirmVoiceSave} className="space-y-4 pt-3 border-t border-[#CAD8D4]">
              {voicePreview.clarificationQuestions.length > 0 && (
                <div className="p-3 rounded-[10px] bg-[#FBF3DE] border border-[#EED59B] text-xs text-[#6B4506] space-y-1">
                  <strong className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> Please verify these details:
                  </strong>
                  {voicePreview.clarificationQuestions.map((q, i) => <p key={i}>• {q}</p>)}
                </div>
              )}

              {voicePreview.possibleDuplicates.length > 0 && (
                <div className="p-3 rounded-[10px] bg-[#FEF3F2] border border-[#FECDCA] text-xs text-[#912018]">
                  <strong>{t('calendar.duplicateWarning', 'Possible duplicate task found on this date')}:</strong>{' '}
                  {voicePreview.possibleDuplicates.map((d) => d.title).join(', ')}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="vt-title" required>Task Title</Label>
                  <Input id="vt-title" value={voicePreview.title} onChange={(e) => setVoicePreview({ ...voicePreview, title: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="vt-type">Activity Type</Label>
                  <Select id="vt-type" value={voicePreview.activityType} onChange={(e) => setVoicePreview({ ...voicePreview, activityType: e.target.value })}>
                    {ACTIVITY_TYPES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="vt-date" required>Date</Label>
                  <Input id="vt-date" type="date" value={voicePreview.date} onChange={(e) => setVoicePreview({ ...voicePreview, date: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="vt-time" required>Time (IST)</Label>
                  <Input id="vt-time" type="time" value={voicePreview.time} onChange={(e) => setVoicePreview({ ...voicePreview, time: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="vt-farm">Farm Plot</Label>
                  <Select id="vt-farm" value={voicePreview.farmId} onChange={(e) => setVoicePreview({ ...voicePreview, farmId: e.target.value })}>
                    <option value="">All / Unlinked</option>
                    {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="vt-crop">Crop</Label>
                  <Input id="vt-crop" value={voicePreview.crop} onChange={(e) => setVoicePreview({ ...voicePreview, crop: e.target.value })} placeholder="Optional" />
                </div>
              </div>
              <div>
                <Label htmlFor="vt-notes">Notes</Label>
                <Textarea id="vt-notes" rows={2} value={voicePreview.notes} onChange={(e) => setVoicePreview({ ...voicePreview, notes: e.target.value })} />
              </div>

              <div className="flex justify-end gap-2">
                <DSButton variant="outline" onClick={() => setVoiceModalOpen(false)}>{t('common.cancel', 'Cancel')}</DSButton>
                <DSButton type="submit" loading={saving}>{t('calendar.confirmSave', 'Confirm & Save Task')}</DSButton>
              </div>
            </form>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        title="Delete Calendar Event?"
        description="This task will be permanently removed from your farming calendar."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
