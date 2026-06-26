"use client";

import { useState, useEffect, useRef } from 'react';
import { apiService } from '@/services/apiService';
import { 
  Send, Bot, User, Paperclip, Loader2, Image as ImageIcon, 
  MessageSquarePlus, Trash2, X, Mic, Volume2, Square,
  Bug, FlaskConical, Shield
} from 'lucide-react';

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
  createdAt: string;
}

export default function ChatPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [sending, setSending] = useState(false);
  
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (activeChatId) {
      fetchMessages(activeChatId);
    }
  }, [activeChatId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChats = async () => {
    try {
      const data = await apiService.getChatHistory();
      setChats(data);
      if (data.length > 0 && !activeChatId) {
        setActiveChatId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingChats(false);
    }
  };

  const fetchMessages = async (chatId: string) => {
    try {
      const chat = await apiService.getChat(chatId);
      setMessages(chat.messages);
    } catch (err) {
      console.error(err);
    }
  };

  const createNewChat = async () => {
    try {
      const res = await apiService.createChat('New Conversation');
      setChats([res.chat, ...chats]);
      setActiveChatId(res.chat.id);
      setMessages([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiService.deleteChat(id);
      setChats(chats.filter(c => c.id !== id));
      if (activeChatId === id) {
        setActiveChatId(chats.length > 1 ? chats.find(c => c.id !== id)?.id || null : null);
        if (chats.length <= 1) setMessages([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleSpeech = (id: string, text: string) => {
    if (!synth) return;
    if (speakingId === id) {
      synth.cancel();
      setSpeakingId(null);
    } else {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'hi-IN'; // Default to Indian accent/language for the AI
      utterance.onend = () => setSpeakingId(null);
      synth.speak(utterance);
      setSpeakingId(id);
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => prev + (prev ? ' ' : '') + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !selectedImage) || sending) return;

    // Create chat if none exists
    let currentChatId = activeChatId;
    if (!currentChatId) {
      try {
        const res = await apiService.createChat(input.trim().substring(0, 30) || 'Image Query');
        currentChatId = res.chat.id;
        setChats([res.chat, ...chats]);
        setActiveChatId(currentChatId);
      } catch (err) {
        console.error(err);
        return;
      }
    }

    // Optimistic UI update
    const optimisticUserMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      imageUrl: imagePreview || undefined,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticUserMsg]);
    
    const textToSend = input;
    const imgToSend = selectedImage;
    
    setInput('');
    clearImage();
    setSending(true);

    try {
      // If we don't have currentChatId here, something went very wrong
      if(!currentChatId) return;
      
      const res = await apiService.sendMessage(currentChatId, textToSend, imgToSend || undefined);
      
      // Update with actual user message (for real ID) and assistant message
      setMessages(prev => [
        ...prev.filter(m => m.id !== optimisticUserMsg.id), 
        res.userMessage, 
        res.assistantMessage
      ]);
      
      // Refresh chat list to update title and timestamps
      fetchChats();
    } catch (err) {
      console.error(err);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== optimisticUserMsg.id));
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-72px)] bg-[#fcfaf7]">
      {/* Sidebar */}
      <div className="w-80 border-r border-border bg-white flex-col hidden md:flex">
        <div className="p-4 border-b border-border">
          <button onClick={createNewChat} className="btn-primary w-full flex items-center justify-center gap-2 py-3 shadow-sm">
            <MessageSquarePlus size={18} /> New Chat
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loadingChats ? (
            <div className="flex justify-center p-4"><Loader2 className="animate-spin text-primary" /></div>
          ) : chats.length === 0 ? (
            <p className="text-center text-sm text-grey mt-4">No recent chats</p>
          ) : (
            chats.map(chat => (
              <div 
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                className={`p-3 rounded-xl cursor-pointer flex items-start justify-between group transition-colors ${
                  activeChatId === chat.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-50 text-charcoal'
                }`}
              >
                <div className="truncate pr-2">
                  <p className={`text-sm font-medium truncate ${activeChatId === chat.id ? 'text-primary' : ''}`}>
                    {chat.title}
                  </p>
                  <p className="text-xs text-grey mt-1">
                    {new Date(chat.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <button 
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="text-grey hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Mobile Header (optional, usually handled by main layout, but good for context) */}
        <div className="md:hidden p-4 border-b border-border bg-white flex justify-between items-center">
          <h2 className="font-semibold text-charcoal flex items-center gap-2"><Bot size={18} className="text-primary"/> Crop AI</h2>
          <button onClick={createNewChat} className="text-primary"><MessageSquarePlus size={20} /></button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-90 px-4">
              <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6 text-primary shadow-sm border border-green-100">
                <Bot size={40} />
              </div>
              <h3 className="heading-h4 text-charcoal mb-3 text-2xl">Hello! I'm Crop AI.</h3>
              <p className="text-body text-grey max-w-md mb-8">
                I'm your all-in-one smart agricultural assistant. You can chat with me, or simply upload photos of your plants to detect diseases, get fertilizer plans, and ask about pests!
              </p>
              
              <div className="flex flex-wrap justify-center gap-3 max-w-lg">
                <button 
                  onClick={() => setInput("Can you help me identify a disease on my crop? I will upload a photo.")}
                  className="px-4 py-2 bg-white border border-border rounded-full text-sm font-medium text-charcoal shadow-sm hover:border-primary hover:text-primary transition-all flex items-center gap-2"
                >
                  <Bug size={16} /> Detect Disease
                </button>
                <button 
                  onClick={() => setInput("I need a fertilizer recommendation for my field.")}
                  className="px-4 py-2 bg-white border border-border rounded-full text-sm font-medium text-charcoal shadow-sm hover:border-primary hover:text-primary transition-all flex items-center gap-2"
                >
                  <FlaskConical size={16} /> Calculate Fertilizer
                </button>
                <button 
                  onClick={() => setInput("What are the current pest risks for my crop?")}
                  className="px-4 py-2 bg-white border border-border rounded-full text-sm font-medium text-charcoal shadow-sm hover:border-primary hover:text-primary transition-all flex items-center gap-2"
                >
                  <Shield size={16} /> Pest Advice
                </button>
              </div>
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`flex gap-3 sm:gap-4 max-w-3xl ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center mt-1 ${
                  msg.role === 'user' ? 'bg-primary text-white' : 'bg-green-100 text-green-700'
                }`}>
                  {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className={`space-y-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  {msg.imageUrl && (
                    <img 
                      src={msg.imageUrl.startsWith('blob:') ? msg.imageUrl : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000'}${msg.imageUrl}`}
                      alt="Upload" 
                      className="max-w-[240px] sm:max-w-xs rounded-xl shadow-sm border border-border object-cover" 
                    />
                  )}
                  {msg.content && (
                    <div className={`p-4 rounded-2xl whitespace-pre-wrap text-[15px] shadow-sm relative group ${
                      msg.role === 'user' 
                        ? 'bg-primary text-white rounded-tr-sm' 
                        : 'bg-white border border-border text-charcoal rounded-tl-sm'
                    }`}>
                      {msg.content}
                      {msg.role === 'assistant' && (
                        <button 
                          onClick={() => toggleSpeech(msg.id, msg.content)}
                          className="absolute -right-10 top-2 p-2 text-grey hover:text-primary transition-colors bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100"
                          title="Read aloud"
                        >
                          {speakingId === msg.id ? <Square size={16} className="text-red-500 fill-red-500" /> : <Volume2 size={16} />}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          
          {sending && (
            <div className="flex gap-4 max-w-3xl mr-auto">
              <div className="w-8 h-8 shrink-0 rounded-full bg-green-100 text-green-700 flex items-center justify-center mt-1">
                <Bot size={16} />
              </div>
              <div className="bg-white border border-border rounded-2xl rounded-tl-sm p-4 shadow-sm flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary/40 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-border p-4">
          <div className="max-w-4xl mx-auto">
            {imagePreview && (
              <div className="mb-3 relative inline-block">
                <img src={imagePreview} alt="Preview" className="h-20 rounded-lg border border-border shadow-sm object-cover" />
                <button 
                  onClick={clearImage}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            
            <form onSubmit={handleSend} className="flex items-end gap-2">
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleImageSelect}
              />
              
              <button 
                type="button" 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-grey hover:text-primary hover:bg-primary/5 rounded-full transition-colors shrink-0"
              >
                <Paperclip size={22} />
              </button>
              
              {/* Web Speech API for Mic */}
              <button 
                type="button" 
                onClick={startListening}
                className={`p-3 hover:bg-primary/5 rounded-full transition-colors shrink-0 hidden sm:block ${isListening ? 'text-red-500 bg-red-50 animate-pulse' : 'text-grey hover:text-primary'}`}
              >
                <Mic size={22} />
              </button>
              
              <div className="flex-1 bg-gray-50 border border-border rounded-2xl focus-within:border-primary focus-within:ring-1 focus-within:ring-primary overflow-hidden shadow-inner">
                <textarea 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder="Ask the Crop Doctor..."
                  className="w-full bg-transparent p-3 max-h-32 min-h-[50px] resize-none focus:outline-none text-[15px]"
                  rows={1}
                />
              </div>
              
              <button 
                type="submit" 
                disabled={(!input.trim() && !selectedImage) || sending}
                className="p-3 bg-primary text-white rounded-full hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shrink-0 transition-transform active:scale-95"
              >
                <Send size={20} className={sending ? "opacity-0" : ""} />
                {sending && <Loader2 size={20} className="absolute inset-0 m-auto animate-spin" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
