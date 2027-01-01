'use client';

import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Bot, User as UserIcon, Trash2 } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { apiService } from '@/services/apiService';
import { VoiceInput, SpeakButton } from '../ui/VoiceInput';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function KisanAIWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const { language } = useAppSelector((state) => state.i18n);
  const { user } = useAppSelector((state) => state.auth);
  const activeLang = user?.language || language || 'en';
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([{ role: 'assistant', content: 'Namaste! Ask me about crops, weather, soil, or mandi prices.' }]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const ensureChatSession = async (): Promise<string> => {
    if (chatId) return chatId;
    const created = (await apiService.createChat('Quick Kisan AI')) as { chat?: { id?: string } };
    const newId = created?.chat?.id;
    if (!newId) throw new Error('Unable to start chat session');
    setChatId(newId);
    return newId;
  };

  const handleSend = async (content: string) => {
    if (!content.trim() || isTyping) return;
    setMessages((prev) => [...prev, { role: 'user', content }]);
    setInput('');
    setIsTyping(true);

    try {
      const activeChatId = await ensureChatSession();
      const res = (await apiService.sendMessage(activeChatId, content, undefined, activeLang)) as {
        assistantMessage?: { content?: string };
      };
      const reply = res?.assistantMessage?.content || 'I could not generate a response right now.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Kisan AI is currently unavailable. Please check your connection or retry.' },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label={isOpen ? 'Close Kisan AI Advisor' : 'Open Kisan AI Advisor'}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 w-14 h-14 bg-[#0E4D5C] hover:bg-[#0D3B46] text-white rounded-full flex items-center justify-center shadow-xl transition-all z-40 cursor-pointer"
      >
        {isOpen ? <X size={22} /> : <MessageCircle size={24} />}
      </button>

      {isOpen && (
        <div className="fixed bottom-36 lg:bottom-24 right-4 lg:right-6 w-[calc(100vw-2rem)] max-w-[370px] h-[480px] bg-white rounded-2xl shadow-2xl border border-[#D5E0DE] flex flex-col z-40 overflow-hidden">
          <div className="bg-[#0E4D5C] p-4 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center">
                <Bot size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm">Kisan AI Advisor</h3>
                <p className="text-[11px] text-[#CBE4EB]">Quick field Q&A ({activeLang.toUpperCase()})</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Reset widget conversation"
              onClick={() => { setChatId(null); setMessages([{ role: 'assistant', content: 'Started a fresh quick chat. How can I help?' }]); }}
              className="p-1.5 rounded-lg hover:bg-white/15 text-[#CBE4EB] cursor-pointer"
            >
              <Trash2 size={15} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3 bg-[#F7F9F7]">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    msg.role === 'user' ? 'bg-[#0E4D5C] text-white' : 'bg-[#E6F1F3] text-[#0E4D5C]'
                  }`}
                >
                  {msg.role === 'user' ? <UserIcon size={14} /> : <Bot size={14} />}
                </div>
                <div className="max-w-[78%] space-y-1">
                  <div
                    className={`px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#0E4D5C] text-white rounded-tr-sm'
                        : 'bg-white border border-[#D5E0DE] text-[#0D2026] rounded-tl-sm shadow-xs'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.role === 'assistant' && <SpeakButton text={msg.content} language={activeLang} />}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-2 items-center text-xs text-[#536B72]">
                <div className="w-7 h-7 rounded-full bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center shrink-0">
                  <Bot size={14} />
                </div>
                <div className="px-3 py-2 bg-white border border-[#D5E0DE] rounded-2xl">Thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-2.5 bg-white border-t border-[#D5E0DE] flex items-center gap-1.5">
            <VoiceInput compact language={activeLang} onResult={(text) => handleSend(text)} />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
              placeholder="Ask about crop, weather, price..."
              className="flex-1 h-10 bg-[#F7F9F7] border border-[#B7C8C5] rounded-xl px-3 text-xs focus:outline-none focus:border-[#237A3B] text-[#0D2026]"
            />
            <button
              type="button"
              aria-label="Send message"
              onClick={() => handleSend(input)}
              disabled={!input.trim() || isTyping}
              className="w-10 h-10 bg-[#0E4D5C] text-white rounded-xl flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
