import { fetchApi, downloadAuthorizedBlob } from '@/lib/api';

function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.append(k, String(v));
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const apiService = {
  // Public CMS & Content
  getStats: () => fetchApi('/stats'),
  getSolutions: () => fetchApi('/solutions'),
  getFeatures: () => fetchApi('/features'),
  getTeam: () => fetchApi('/team'),
  getImpact: () => fetchApi('/impact'),
  getPublicContent: (type?: string) => fetchApi(`/content${qs({ type })}`),
  getPublicSchemes: () => fetchApi('/schemes/public'),
  submitContact: (data: Record<string, unknown>) =>
    fetchApi('/contact', { method: 'POST', body: JSON.stringify(data) }),

  // Account & Security
  getSessions: () => fetchApi('/auth/sessions'),
  revokeSession: (id: string) => fetchApi(`/auth/sessions/${id}`, { method: 'DELETE' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    fetchApi('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  exportMyData: () => downloadAuthorizedBlob('/auth/export-data'),
  deleteMyAccount: (confirmation: string) =>
    fetchApi('/auth/account', { method: 'DELETE', body: JSON.stringify({ confirmation }) }),

  // Disease Scan
  scanImage: async (file: File, cropType?: string, stage1Hint?: string, farmId?: string, notes?: string) => {
    const formData = new FormData();
    formData.append('image', file);
    if (cropType) formData.append('cropType', cropType);
    if (stage1Hint) formData.append('stage1Hint', stage1Hint);
    if (farmId) formData.append('farmId', farmId);
    if (notes) formData.append('notes', notes);
    return fetchApi('/scan/detect', { method: 'POST', body: formData });
  },
  getScanHistory: (params: { page?: number; limit?: number; search?: string; crop?: string; status?: string; farmId?: string; from?: string; to?: string } = {}) =>
    fetchApi(`/scan/history${qs(params)}`),
  getScan: (id: string) => fetchApi(`/scan/${id}`),
  deleteScan: (id: string) => fetchApi(`/scan/${id}`, { method: 'DELETE' }),
  submitScanFeedback: (id: string, feedback: 'helpful' | 'inaccurate', notes?: string) =>
    fetchApi(`/scan/${id}/feedback`, { method: 'PATCH', body: JSON.stringify({ feedback, notes }) }),

  // Chat / Kisan AI Advisor
  createChat: (title?: string, contextType?: string) =>
    fetchApi('/chat/new', { method: 'POST', body: JSON.stringify({ title, contextType }) }),
  sendMessage: (chatId: string, content: string, img?: File, language?: string) => {
    const formData = new FormData();
    if (content) formData.append('content', content);
    if (img) formData.append('image', img);
    if (language) formData.append('language', language);
    return fetchApi(`/chat/${chatId}/message`, { method: 'POST', body: formData });
  },
  getChatHistory: () => fetchApi('/chat/history'),
  getChat: (id: string) => fetchApi(`/chat/${id}`),
  deleteChat: (id: string) => fetchApi(`/chat/${id}`, { method: 'DELETE' }),
  submitChatFeedback: (chatId: string, messageId: string, payload: { feedback?: 'up' | 'down'; flagged?: boolean; flagReason?: string }) =>
    fetchApi(`/chat/${chatId}/messages/${messageId}/feedback`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Weather
  getWeatherBundle: (lat?: number, lon?: number) => fetchApi(`/weather/bundle${qs({ lat, lon })}`),
  getCurrentWeather: (lat?: number, lon?: number) => fetchApi(`/weather/current${qs({ lat, lon })}`),
  getWeatherForecast: (lat?: number, lon?: number) => fetchApi(`/weather/forecast${qs({ lat, lon })}`),
  getSprayWindow: (lat?: number, lon?: number) => fetchApi(`/weather/spray-window${qs({ lat, lon })}`),

  // Market Prices
  getMarketPricesMeta: (params: { state?: string; district?: string; crop?: string; market?: string; search?: string; from?: string; to?: string; limit?: number } = {}) =>
    fetchApi(`/market/prices${qs({ ...params, includeMeta: true })}`),
  getMarketPrices: (state?: string, district?: string, crop?: string) =>
    fetchApi(`/market/prices${qs({ state, district, crop })}`),
  getMarketStates: () => fetchApi('/market/states'),
  getAvailableCrops: () => fetchApi('/market/crops'),
  getAvailableDistricts: (state?: string) => fetchApi(`/market/districts${qs({ state })}`),

  // Calendar (AI Suggestions + Voice Parser + Persisted CRUD)
  getCropCalendar: (data: { crop: string; sowingDate: string; region: string; language?: string }) =>
    fetchApi('/calendar/generate', { method: 'POST', body: JSON.stringify(data) }),
  parseVoiceCalendarTask: (transcript: string, language?: string) =>
    fetchApi('/calendar/parse-voice', { method: 'POST', body: JSON.stringify({ transcript, language }) }),
  getCalendarEvents: (params: { farmId?: string; crop?: string; activityType?: string; status?: string; from?: string; to?: string } = {}) =>
    fetchApi(`/calendar/events${qs(params)}`),
  createCalendarEvent: (payload: Record<string, unknown>) =>
    fetchApi('/calendar/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateCalendarEvent: (id: string, payload: Record<string, unknown>) =>
    fetchApi(`/calendar/events/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCalendarEvent: (id: string) =>
    fetchApi(`/calendar/events/${id}`, { method: 'DELETE' }),

  // Fertilizer
  getFertilizerRecommendation: (data: Record<string, unknown>) =>
    fetchApi('/fertilizer/recommend', { method: 'POST', body: JSON.stringify(data) }),
  getFertilizerHistory: () => fetchApi('/fertilizer/history'),
  deleteFertilizerPlan: (id: string) => fetchApi(`/fertilizer/${id}`, { method: 'DELETE' }),

  // Pest Monitoring
  getPestRiskPrediction: (data: Record<string, unknown>) =>
    fetchApi('/pest/predict', { method: 'POST', body: JSON.stringify(data) }),
  getPestObservations: () => fetchApi('/pest/observations'),
  createPestObservation: (payload: { crop: string; pestName: string; severity?: string; description?: string; locationLabel?: string; farmId?: string; image?: File }) => {
    const fd = new FormData();
    fd.append('crop', payload.crop);
    fd.append('pestName', payload.pestName);
    if (payload.severity) fd.append('severity', payload.severity);
    if (payload.description) fd.append('description', payload.description);
    if (payload.locationLabel) fd.append('locationLabel', payload.locationLabel);
    if (payload.farmId) fd.append('farmId', payload.farmId);
    if (payload.image) fd.append('image', payload.image);
    return fetchApi('/pest/observations', { method: 'POST', body: fd });
  },
  updatePestObservationStatus: (id: string, status: string) =>
    fetchApi(`/pest/observations/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deletePestObservation: (id: string) => fetchApi(`/pest/observations/${id}`, { method: 'DELETE' }),

  // Yield Estimator
  getYieldEstimate: (data: Record<string, unknown>) =>
    fetchApi('/yield/estimate', { method: 'POST', body: JSON.stringify(data) }),
  getYieldHistory: () => fetchApi('/yield/history'),
  deleteYieldEstimate: (id: string) => fetchApi(`/yield/${id}`, { method: 'DELETE' }),

  // Government Schemes
  getSchemesList: (params: { search?: string; scope?: string; state?: string; crop?: string } = {}) =>
    fetchApi(`/scheme/list${qs(params)}`),
  getGovernmentSchemes: (data: Record<string, unknown>) =>
    fetchApi('/scheme/find', { method: 'POST', body: JSON.stringify(data) }),

  // Farms & Connected Manual Farm Records
  getFarms: (includeArchived = false) => fetchApi(`/farms${qs({ includeArchived })}`),
  getFarm: (id: string) => fetchApi(`/farms/${id}`),
  createFarm: (data: Record<string, unknown>) =>
    fetchApi('/farms', { method: 'POST', body: JSON.stringify(data) }),
  updateFarm: (id: string, data: Record<string, unknown>) =>
    fetchApi(`/farms/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFarm: (id: string) => fetchApi(`/farms/${id}`, { method: 'DELETE' }),

  getFarmSnapshot: (farmId: string) => fetchApi(`/farm-records/snapshot/${farmId}`),
  getFarmTimeline: (farmId?: string, limit = 25) => fetchApi(`/farm-records/timeline${qs({ farmId, limit })}`),
  getSoilRecords: (farmId?: string) => fetchApi(`/farm-records/soil${qs({ farmId })}`),
  createSoilRecord: (payload: Record<string, unknown>) =>
    fetchApi('/farm-records/soil', { method: 'POST', body: JSON.stringify(payload) }),
  updateSoilRecord: (id: string, payload: Record<string, unknown>) =>
    fetchApi(`/farm-records/soil/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSoilRecord: (id: string) => fetchApi(`/farm-records/soil/${id}`, { method: 'DELETE' }),
  getFertilizerApps: (farmId?: string) => fetchApi(`/farm-records/fertilizer${qs({ farmId })}`),
  createFertilizerApp: (payload: Record<string, unknown>) =>
    fetchApi('/farm-records/fertilizer', { method: 'POST', body: JSON.stringify(payload) }),
  updateFertilizerApp: (id: string, payload: Record<string, unknown>) =>
    fetchApi(`/farm-records/fertilizer/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteFertilizerApp: (id: string) => fetchApi(`/farm-records/fertilizer/${id}`, { method: 'DELETE' }),
  getIrrigationRecords: (farmId?: string) => fetchApi(`/farm-records/irrigation${qs({ farmId })}`),
  createIrrigationRecord: (payload: Record<string, unknown>) =>
    fetchApi('/farm-records/irrigation', { method: 'POST', body: JSON.stringify(payload) }),
  deleteIrrigationRecord: (id: string) => fetchApi(`/farm-records/irrigation/${id}`, { method: 'DELETE' }),
  getCropCycles: (farmId?: string) => fetchApi(`/farm-records/crop-cycles${qs({ farmId })}`),
  createCropCycle: (payload: Record<string, unknown>) =>
    fetchApi('/farm-records/crop-cycles', { method: 'POST', body: JSON.stringify(payload) }),
  updateCropCycle: (id: string, payload: Record<string, unknown>) =>
    fetchApi(`/farm-records/crop-cycles/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Notifications & Alerts
  getNotifications: () => fetchApi('/notifications'),
  markNotificationRead: (id: string) => fetchApi(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => fetchApi('/notifications/read-all', { method: 'POST' }),
  getActiveAlerts: (state?: string) => fetchApi(`/notifications/active-alerts${qs({ state })}`),

  // Admin Portal APIs
  getAdminMe: () => fetchApi('/admin/me'),
  getAdminOverview: (days = 30) => fetchApi(`/admin/overview${qs({ days })}`),
  getAdminStats: () => fetchApi('/admin/stats'),
  getAdminUsers: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/users${qs(params)}`),
  updateAdminUserStatus: (id: string, status: 'active' | 'suspended', reason: string) =>
    fetchApi(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }),
  updateAdminUserRole: (id: string, role: string, reason: string) =>
    fetchApi(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role, reason }) }),
  getAdminSupport: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/support${qs(params)}`),
  updateAdminSupport: (id: number, status: string, resolutionNote?: string) =>
    fetchApi(`/admin/support/${id}`, { method: 'PATCH', body: JSON.stringify({ status, resolutionNote }) }),
  getAdminFarms: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/farms${qs(params)}`),
  getAdminScans: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/scans${qs(params)}`),
  reviewAdminScan: (id: string, payload: { reviewStatus: string; confirmedDisease?: string; correctionReason?: string }) =>
    fetchApi(`/admin/scans/${id}/review`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getAdminAdvisor: (flagged = false) => fetchApi(`/admin/advisor${qs({ flagged })}`),
  getAdminWeather: () => fetchApi('/admin/weather'),
  getAdminAlerts: () => fetchApi('/admin/alerts'),
  createAdminAlert: (payload: Record<string, unknown>) =>
    fetchApi('/admin/alerts', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdminAlertStatus: (id: string, status: string) =>
    fetchApi(`/admin/alerts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getAdminMarket: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/market${qs(params)}`),
  correctAdminMarketPrice: (id: string, payload: { price: number; unit?: string; correctionReason: string }) =>
    fetchApi(`/admin/market/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  triggerAdminMarketSync: () => fetchApi('/admin/market/sync', { method: 'POST' }),
  getAdminContent: () => fetchApi('/admin/content'),
  createAdminScheme: (payload: Record<string, unknown>) =>
    fetchApi('/admin/content/schemes', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdminSchemeStatus: (id: string, status: string) =>
    fetchApi(`/admin/content/schemes/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  createAdminContentItem: (payload: Record<string, unknown>) =>
    fetchApi('/admin/content/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdminContentItemStatus: (id: string, status: string) =>
    fetchApi(`/admin/content/items/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getAdminAnalytics: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/analytics${qs(params)}`),
  getReportDefinitions: () => fetchApi('/admin/reports/definitions'),
  previewReport: (payload: { reportType: string; filters?: Record<string, unknown>; columns?: string[] }) =>
    fetchApi('/admin/reports/preview', { method: 'POST', body: JSON.stringify(payload) }),
  exportReport: (payload: { reportType: string; format: 'csv' | 'xlsx' | 'pdf'; filters?: Record<string, unknown>; columns?: string[]; name?: string }) =>
    downloadAuthorizedBlob('/admin/reports/export', { method: 'POST', body: JSON.stringify(payload) }),
  getReportHistory: () => fetchApi('/admin/reports/history'),
  downloadStoredReport: (id: string) => downloadAuthorizedBlob(`/admin/reports/${id}/download`),
  getAdminAuditLogs: (params: Record<string, string | number | undefined> = {}) => fetchApi(`/admin/audit-logs${qs(params)}`),
  getAdminSystem: () => fetchApi('/admin/system'),
  getAdminSettings: () => fetchApi('/admin/settings'),

  healthCheck: () => fetchApi('/health'),
};
