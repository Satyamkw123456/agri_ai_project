"use client";

import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Bot, User as UserIcon } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import { VoiceInput } from '../ui/VoiceInput';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function KisanAIWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const { user } = useAppSelector((state) => state.auth);
  const { language } = useAppSelector((state) => state.i18n);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('kisanai_history');
    if (saved) {
      try {
        setMessages(JSON.parse(saved).slice(-20)); // Keep last 20
      } catch (e) {}
    } else {
      setMessages([{ role: 'assistant', content: 'Namaste! How can I help with your farm today?' }]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('kisanai_history', JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speakText = (text: string, lang: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop any ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (content: string) => {
    if (!content.trim()) return;
    
    const newMessages: Message[] = [...messages, { role: 'user', content }];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          cropType: user?.mainCrops || 'Unknown',
          state: user?.state || 'India',
          district: user?.district || 'Unknown',
          language,
          history: messages.slice(-5) // Send last 5 for context
        })
      });

      if (!response.body) throw new Error('No stream body');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let assistantResponse = '';

      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value, { stream: true });
        assistantResponse += chunkValue;
        
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].content = assistantResponse;
          return updated;
        });
      }
      
      setIsTyping(false);
      speakText(assistantResponse, language);

    } catch (error) {
      console.error(error);
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Sorry, I am having trouble connecting right now.' }]);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all z-50 animate-bounce hover:animate-none"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={28} />}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-[360px] h-[500px] bg-white rounded-2xl shadow-2xl border border-border flex flex-col z-50 animate-fade-up overflow-hidden">
          {/* Header */}
          <div className="bg-primary p-4 text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Bot size={24} />
            </div>
            <div>
              <h3 className="font-bold">KisanAI Advisor</h3>
              <p className="text-xs text-white/80">Available 24/7</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-warm">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-primary/20 text-primary' : 'bg-charcoal text-white'}`}>
                  {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
                </div>
                <div className={`p-3 rounded-2xl max-w-[75%] text-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-white border border-border text-charcoal rounded-tl-none shadow-sm'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex gap-2">
                <div className="w-8 h-8 rounded-full bg-charcoal text-white flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
                <div className="p-3 bg-white border border-border text-charcoal rounded-2xl rounded-tl-none shadow-sm flex gap-1 items-center">
                  <span className="w-2 h-2 bg-grey rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-grey rounded-full animate-bounce delay-75"></span>
                  <span className="w-2 h-2 bg-grey rounded-full animate-bounce delay-150"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-3 bg-white border-t border-border flex items-center gap-2">
            <VoiceInput 
              language={language}
              onResult={(text) => handleSend(text)}
              className="shrink-0"
            />
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
              placeholder="Type your question..."
              className="flex-1 border border-border rounded-full px-4 py-2 text-sm focus:outline-none focus:border-primary text-charcoal"
            />
            <button 
              onClick={() => handleSend(input)}
              disabled={!input.trim() || isTyping}
              className="w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center shrink-0 disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
