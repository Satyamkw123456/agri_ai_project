'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Bot,
  User,
  Paperclip,
  Loader2,
  MessageSquarePlus,
  Trash2,
  X,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Flag,
  RotateCcw,
  PanelLeft,
  Bug,
  FlaskConical,
  CloudSun,
  TrendingUp,
} from 'lucide-react';
import { clsx } from 'clsx';
import { apiService } from '@/services/apiService';
import { resolveMediaUrl } from '@/lib/api';
import { useAppSelector } from '@/store/hooks';
import { useTranslation } from 'react-i18next';
import { VoiceInput, SpeakButton } from '@/components/ui/VoiceInput';
import { ConfirmDialog, DSButton, Badge, ErrorBanner, useToast } from '@/components/ui/primitives';

interface Chat {
  id: string;
  title: string;
  updatedAt: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  provider?: string | null;
  latencyMs?: number | null;
  toolsUsed?: string[];
  feedback?: 'up' | 'down' | null;
  flagged?: boolean;
  createdAt: string;
}

const SUGGESTED_PROMPTS = [
  { icon: CloudSun, label: 'Weather & spraying', text: 'Based on my farm weather forecast, is it suitable to spray today?' },
  { icon: TrendingUp, label: 'Mandi prices', text: 'What are the latest available mandi prices in my state?' },
  { icon: Bug, label: 'Pest scouting', text: 'What early pest or fungal signs should I scout for this week?' },
  { icon: FlaskConical, label: 'Soil & NPK', text: 'How should I interpret Soil Health Card N, P, K values before sowing?' },
];

export default function KisanAdvisorPage() {
  const { user } = useAppSelector((state) => state.auth);
  const { i18n } = useTranslation();
  const { notify } = useToast();

  const [chatLang, setChatLang] = useState<'en' | 'hi' | 'mr'>(() => {
    const initial = (i18n.language || user?.language || 'en').slice(0, 2);
    return initial === 'hi' || initial === 'mr' ? initial : 'en';
  });

  useEffect(() => {
    const norm = (i18n.language || user?.language || 'en').slice(0, 2);
    if (norm === 'en' || norm === 'hi' || norm === 'mr') {
      setChatLang(norm);
    }
  }, [i18n.language, user?.language]);

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const lang = chatLang;

  const fetchChats = useCallback(async () => {
    try {
      const data = (await apiService.getChatHistory()) as Chat[];
      const list = Array.isArray(data) ? data : [];
      setChats(list);
      if (list.length > 0) setActiveChatId((prev) => prev || list[0].id);
    } catch {
      setError('Unable to load conversation history.');
    } finally {
      setLoadingChats(false);
    }
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      return;
    }
    apiService
      .getChat(activeChatId)
      .then((res) => {
        const chat = res as { messages?: Message[] };
        setMessages(chat.messages || []);
      })
      .catch(() => setError('Failed to load chat messages.'));
  }, [activeChatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const createNewChat = async () => {
    try {
      const res = (await apiService.createChat('New Conversation')) as { chat: Chat };
      setChats((prev) => [res.chat, ...prev]);
      setActiveChatId(res.chat.id);
      setMessages([]);
      setSidebarOpen(false);
      setError(null);
    } catch {
      notify('Could not create a new conversation.', 'error');
    }
  };

  const confirmDeleteChat = async () => {
    if (!deleteTargetId) return;
    try {
      await apiService.deleteChat(deleteTargetId);
      setChats((prev) => {
        const remaining = prev.filter((c) => c.id !== deleteTargetId);
        if (activeChatId === deleteTargetId) {
          setActiveChatId(remaining[0]?.id || null);
        }
        return remaining;
      });
      notify('Conversation deleted.', 'success');
    } catch {
      notify('Could not delete conversation.', 'error');
    } finally {
      setDeleteTargetId(null);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const sendText = async (rawText: string, attachedFile?: File | null) => {
    const trimmed = rawText.trim();
    if ((!trimmed && !attachedFile) || sending) return;

    setError(null);
    setLastFailedText(null);
    setSending(true);

    let chatId = activeChatId;
    try {
      if (!chatId) {
        const created = (await apiService.createChat(trimmed.slice(0, 40) || 'Image query')) as { chat: Chat };
        chatId = created.chat.id;
        setChats((prev) => [created.chat, ...prev]);
        setActiveChatId(chatId);
      }

      const tempId = `temp-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: tempId,
          role: 'user',
          content: trimmed,
          imageUrl: attachedFile ? URL.createObjectURL(attachedFile) : undefined,
          createdAt: new Date().toISOString(),
        },
      ]);
      setInput('');
      clearImage();

      const res = (await apiService.sendMessage(chatId, trimmed, attachedFile || undefined, lang)) as {
        userMessage: Message;
        assistantMessage: Message;
      };

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.userMessage,
        res.assistantMessage,
      ]);
      fetchChats();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kisan AI Advisor failed to respond.';
      setError(msg);
      setLastFailedText(trimmed);
      setMessages((prev) => prev.filter((m) => !m.id.startsWith('temp-')));
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = async (msg: Message, payload: { feedback?: 'up' | 'down'; flagged?: boolean }) => {
    if (!activeChatId) return;
    try {
      await apiService.submitChatFeedback(activeChatId, msg.id, payload);
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, ...payload } : m))
      );
      notify(payload.flagged ? 'Response flagged for expert review.' : 'Feedback recorded.', 'success');
    } catch {
      notify('Unable to submit feedback right now.', 'error');
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => notify('Copied response.', 'info'));
  };

  return (
    <div className="flex h-[calc(100vh-68px)] bg-[#F3F6F5] relative overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Conversation History Sidebar */}
      <aside
        className={clsx(
          'w-72 bg-white border-r border-[#CAD8D4] flex flex-col shrink-0 z-40 transition-transform',
          'fixed md:static inset-y-0 left-0 md:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-4 border-b border-[#DCE7E4] flex items-center justify-between gap-2">
          <DSButton onClick={createNewChat} size="sm" className="flex-1">
            <MessageSquarePlus className="w-4 h-4" /> New Chat
          </DSButton>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close history" className="md:hidden p-2 rounded-lg hover:bg-[#EAF1EF]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-2.5 space-y-1">
          {loadingChats ? (
            <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#0E4D5C]" /></div>
          ) : chats.length === 0 ? (
            <p className="text-xs text-[#536B72] text-center py-8 px-3">
              No saved conversations yet. Ask your first question to start.
            </p>
          ) : (
            chats.map((c) => (
              <div
                key={c.id}
                onClick={() => { setActiveChatId(c.id); setSidebarOpen(false); }}
                className={clsx(
                  'group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition-colors',
                  activeChatId === c.id ? 'bg-[#E6F1F3] text-[#0E4D5C] font-semibold' : 'hover:bg-[#EAF1EF] text-[#172D32]'
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm">{c.title || 'Conversation'}</p>
                  <p className="text-[10px] text-[#536B72] mt-0.5">{new Date(c.updatedAt).toLocaleDateString()}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete conversation ${c.title}`}
                  onClick={(e) => { e.stopPropagation(); setDeleteTargetId(c.id); }}
                  className="p-1 rounded text-[#536B72] hover:text-[#B42318] opacity-70 group-hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-4 py-3 bg-white border-b border-[#CAD8D4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open chat history"
              className="md:hidden p-2 rounded-lg hover:bg-[#EAF1EF]"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-lg bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[#172D32] truncate">Kisan AI Advisor</h1>
              <p className="text-[11px] text-[#536B72] truncate">
                Uses your saved farm context, weather, and mandi data when available
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Conversation reply language"
              value={chatLang}
              onChange={(e) => setChatLang(e.target.value as 'en' | 'hi' | 'mr')}
              className="min-h-[38px] px-2.5 rounded-[8px] border border-[#9CB3AD] bg-white text-xs font-semibold text-[#172D32] focus:outline-none focus:border-[#0E4D5C]"
            >
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
            <span className="hidden sm:inline-flex"><Badge tone="neutral">Preliminary Guidance</Badge></span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-5">
          {error && (
            <div className="max-w-3xl mx-auto">
              <ErrorBanner
                message={error}
                onRetry={lastFailedText ? () => sendText(lastFailedText) : undefined}
              />
            </div>
          )}

          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mx-auto mb-4">
                <Bot className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-[#172D32]">Ask Kisan AI about your farm</h2>
              <p className="text-sm text-[#496168] mt-2 mb-8">
                Responses adapt to your selected language ({lang.toUpperCase()}) and explain uncertainty. Always confirm critical chemical or financial choices with a local KVK expert.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-left">
                {SUGGESTED_PROMPTS.map((sp) => {
                  const Icon = sp.icon;
                  return (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => sendText(sp.text)}
                      className="p-4 rounded-2xl bg-white border border-[#CAD8D4] hover:border-[#237A3B] hover:bg-[#E6F1F3]/40 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0E4D5C] mb-1">
                        <Icon className="w-4 h-4" /> {sp.label}
                      </div>
                      <p className="text-xs text-[#496168]">{sp.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={clsx('flex gap-3 max-w-3xl', m.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto')}
              >
                <div
                  className={clsx(
                    'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1',
                    m.role === 'user' ? 'bg-[#0E4D5C] text-white' : 'bg-[#E6F1F3] text-[#0E4D5C]'
                  )}
                >
                  {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={clsx('flex flex-col gap-1.5 min-w-0', m.role === 'user' ? 'items-end' : 'items-start')}>
                  {m.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMediaUrl(m.imageUrl)}
                      alt="Attached crop photo"
                      className="max-w-[240px] rounded-xl border border-[#CAD8D4] object-cover"
                    />
                  )}
                  {m.content && (
                    <div
                      className={clsx(
                        'px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-xs',
                        m.role === 'user'
                          ? 'bg-[#0E4D5C] text-white rounded-tr-sm'
                          : 'bg-white border border-[#CAD8D4] text-[#172D32] rounded-tl-sm'
                      )}
                    >
                      {m.content}
                    </div>
                  )}

                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#536B72]">
                      <SpeakButton text={m.content} language={lang} />
                      <button
                        type="button"
                        onClick={() => handleCopy(m.content)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[#EAF1EF] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <button
                        type="button"
                        aria-label="Helpful response"
                        onClick={() => handleFeedback(m, { feedback: 'up' })}
                        className={clsx('p-1 rounded-lg hover:bg-[#E6F1F3] cursor-pointer', m.feedback === 'up' && 'text-[#0E4D5C] bg-[#E6F1F3]')}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Not helpful"
                        onClick={() => handleFeedback(m, { feedback: 'down' })}
                        className={clsx('p-1 rounded-lg hover:bg-[#FEF3F2] cursor-pointer', m.feedback === 'down' && 'text-[#B42318] bg-[#FEF3F2]')}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Flag response for review"
                        onClick={() => handleFeedback(m, { flagged: true })}
                        className={clsx('p-1 rounded-lg hover:bg-[#FBF3DE] cursor-pointer', m.flagged && 'text-[#C26B2B]')}
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      {m.provider && <span className="opacity-75">· {m.provider}</span>}
                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#EAF1EF] text-[#0E4D5C] text-[10px]">
                          Context: {m.toolsUsed.join(', ').replace(/_/g, ' ')}
                        </span>
                      )}
                      {m.latencyMs != null && <span className="opacity-75 tabular-nums">({m.latencyMs}ms)</span>}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex gap-3 max-w-3xl mr-auto items-center">
              <div className="w-8 h-8 rounded-full bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white border border-[#CAD8D4] text-sm text-[#496168] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#237A3B]" /> Generating grounded response...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Composer */}
        <div className="bg-white border-t border-[#CAD8D4] p-3 sm:p-4">
          <div className="max-w-4xl mx-auto">
            {imagePreview && (
              <div className="mb-2.5 relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagePreview} alt="Upload preview" className="h-16 rounded-lg border border-[#CAD8D4] object-cover" />
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="Remove attachment"
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#B42318] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => { e.preventDefault(); sendText(input, selectedImage); }}
              className="flex items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) { setSelectedImage(f); setImagePreview(URL.createObjectURL(f)); }
                }}
              />
              <button
                type="button"
                aria-label="Attach crop photo"
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 rounded-xl border border-[#9CB3AD] bg-white hover:bg-[#EAF1EF] flex items-center justify-center text-[#496168] shrink-0 cursor-pointer"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <VoiceInput
                compact
                language={lang}
                onResult={(transcript) => setInput((prev) => `${prev}${prev ? ' ' : ''}${transcript}`)}
                onErrorMessage={(msg) => notify(msg, 'warning')}
              />

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendText(input, selectedImage);
                  }
                }}
                rows={1}
                placeholder="Ask about crops, weather, soil, pests, or mandi prices..."
                className="flex-1 min-h-[40px] max-h-32 px-3.5 py-2.5 rounded-xl bg-[#F3F6F5] border border-[#9CB3AD] text-sm text-[#172D32] resize-none focus:outline-none focus:border-[#237A3B]"
              />

              {lastFailedText && !sending && (
                <DSButton size="md" variant="outline" onClick={() => sendText(lastFailedText)}>
                  <RotateCcw className="w-4 h-4" />
                </DSButton>
              )}

              <DSButton type="submit" disabled={(!input.trim() && !selectedImage) || sending} loading={sending}>
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </DSButton>
            </form>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteChat}
        title="Delete Conversation?"
        description="This will permanently remove the selected conversation and its messages from your history."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
