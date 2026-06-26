const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const apiService = {
  // ============================================
  // CMS Routes (public)
  // ============================================
  getStats: async () => {
    const res = await fetch(`${API_BASE_URL}/stats`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch stats');
    return res.json();
  },
  getSolutions: async () => {
    const res = await fetch(`${API_BASE_URL}/solutions`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch solutions');
    return res.json();
  },
  getFeatures: async () => {
    const res = await fetch(`${API_BASE_URL}/features`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch features');
    return res.json();
  },
  getTeam: async () => {
    const res = await fetch(`${API_BASE_URL}/team`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch team');
    return res.json();
  },
  getImpact: async () => {
    const res = await fetch(`${API_BASE_URL}/impact`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch impact');
    return res.json();
  },
  submitContact: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to submit contact');
    return res.json();
  },

  // ============================================
  // Disease Scan (authenticated)
  // ============================================
  scanImage: async (file: File, cropType?: string, stage1Hint?: string) => {
    const formData = new FormData();
    formData.append('image', file);
    if (cropType) formData.append('cropType', cropType);
    if (stage1Hint) formData.append('stage1Hint', stage1Hint);

    const token = getToken();
    const res = await fetch(`${API_BASE_URL}/scan/detect`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Scan failed');
    }
    return res.json();
  },

  getScanHistory: async (page = 1, limit = 20) => {
    const res = await fetch(`${API_BASE_URL}/scan/history?page=${page}&limit=${limit}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch scan history');
    return res.json();
  },

  getScan: async (id: string) => {
    const res = await fetch(`${API_BASE_URL}/scan/${id}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch scan');
    return res.json();
  },

  // ============================================
  // Chat (localStorage mocked)
  // ============================================
  createChat: async (title?: string) => {
    const chats = JSON.parse(localStorage.getItem('kisan_chats') || '[]');
    const newChat = { id: Date.now().toString(), title: title || 'New Conversation', updatedAt: new Date().toISOString(), messages: [] };
    chats.unshift(newChat);
    localStorage.setItem('kisan_chats', JSON.stringify(chats));
    return { chat: newChat };
  },

  sendMessage: async (chatId: string, content: string, _img?: File) => {
    const chats = JSON.parse(localStorage.getItem('kisan_chats') || '[]');
    const chatIndex = chats.findIndex((c: { id: string }) => c.id === chatId);
    if (chatIndex === -1) throw new Error('Chat not found');
    
    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content: content,
      createdAt: new Date().toISOString()
    };
    chats[chatIndex].messages.push(userMessage);

    let assistantText = '';
    try {
      const res = await fetch(`/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: chats[chatIndex].messages.slice(0, -1).map((m: { role: string; content: string }) => ({ role: m.role, content: m.content })),
          cropType: 'Unknown',
          state: 'Unknown',
          district: 'Unknown',
          language: 'en'
        })
      });
      
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          assistantText += decoder.decode(value, { stream: true });
        }
      }
    } catch (e) {
      console.error(e);
      assistantText = 'Sorry, there was an error connecting to the AI.';
    }

    const assistantMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant' as const,
      content: assistantText,
      createdAt: new Date().toISOString()
    };
    
    chats[chatIndex].messages.push(assistantMessage);
    chats[chatIndex].updatedAt = new Date().toISOString();
    localStorage.setItem('kisan_chats', JSON.stringify(chats));

    return { userMessage, assistantMessage };
  },

  getChatHistory: async () => {
    return JSON.parse(localStorage.getItem('kisan_chats') || '[]').map((c: { id: string; title: string; updatedAt: string }) => ({
      id: c.id,
      title: c.title,
      updatedAt: c.updatedAt
    }));
  },

  getChat: async (id: string) => {
    const chats = JSON.parse(localStorage.getItem('kisan_chats') || '[]');
    const chat = chats.find((c: { id: string }) => c.id === id);
    if (!chat) throw new Error('Chat not found');
    return chat;
  },

  deleteChat: async (id: string) => {
    let chats = JSON.parse(localStorage.getItem('kisan_chats') || '[]');
    chats = chats.filter((c: { id: string }) => c.id !== id);
    localStorage.setItem('kisan_chats', JSON.stringify(chats));
    return { success: true };
  },

  // ============================================
  // Weather (public)
  // ============================================
  getCurrentWeather: async (lat?: number, lon?: number) => {
    const params = new URLSearchParams();
    if (lat) params.append('lat', String(lat));
    if (lon) params.append('lon', String(lon));
    const res = await fetch(`${API_BASE_URL}/weather/current?${params}`);
    if (!res.ok) throw new Error('Failed to fetch weather');
    return res.json();
  },

  getWeatherForecast: async (lat?: number, lon?: number) => {
    const params = new URLSearchParams();
    if (lat) params.append('lat', String(lat));
    if (lon) params.append('lon', String(lon));
    const res = await fetch(`${API_BASE_URL}/weather/forecast?${params}`);
    if (!res.ok) throw new Error('Failed to fetch forecast');
    return res.json();
  },

  getSprayWindow: async (lat?: number, lon?: number) => {
    const params = new URLSearchParams();
    if (lat) params.append('lat', String(lat));
    if (lon) params.append('lon', String(lon));
    const res = await fetch(`${API_BASE_URL}/weather/spray-window?${params}`);
    if (!res.ok) throw new Error('Failed to fetch spray window');
    return res.json();
  },

  // ============================================
  // Market Prices (public)
  // ============================================
  getMarketPrices: async (state?: string, district?: string, crop?: string) => {
    const params = new URLSearchParams();
    if (state) params.append('state', state);
    if (district) params.append('district', district);
    if (crop) params.append('crop', crop);
    
    const res = await fetch(`${API_BASE_URL}/market/prices?${params}`);
    if (!res.ok) throw new Error('Failed to fetch market prices');
    return res.json();
  },

  getAvailableCrops: async () => {
    const res = await fetch(`${API_BASE_URL}/market/crops`);
    if (!res.ok) throw new Error('Failed to fetch available crops');
    return res.json();
  },

  getAvailableDistricts: async (state?: string) => {
    const params = new URLSearchParams();
    if (state) params.append('state', state);
    const res = await fetch(`${API_BASE_URL}/market/districts?${params}`);
    if (!res.ok) throw new Error('Failed to fetch available districts');
    return res.json();
  },

  // ============================================
  // Smart Farming (authenticated)
  // ============================================
  getFertilizerRecommendation: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE_URL}/fertilizer/recommend`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to get recommendation');
    }
    return res.json();
  },

  getPestRiskPrediction: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE_URL}/pest/predict`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to get prediction');
    }
    return res.json();
  },

  getCropCalendar: async (data: { crop: string; sowingDate: string; region: string }) => {
    const res = await fetch(`${API_BASE_URL}/calendar/generate`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to generate calendar');
    }
    return res.json();
  },

  getYieldEstimate: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE_URL}/yield/estimate`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to estimate yield');
    }
    return res.json();
  },

  getGovernmentSchemes: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE_URL}/scheme/find`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to find schemes');
    }
    return res.json();
  },

  getAdminStats: async () => {
    const res = await fetch(`${API_BASE_URL}/admin/stats`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch admin stats');
    return res.json();
  },

  // ============================================
  // Health check
  // ============================================
  healthCheck: async () => {
    const res = await fetch(`${API_BASE_URL}/health`);
    return res.json();
  },
};
