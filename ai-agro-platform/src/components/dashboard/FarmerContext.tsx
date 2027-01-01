'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService } from '@/services/apiService';
import type { FarmRecord } from '@/hooks/useLiveFeeds';
import { useAppSelector } from '@/store/hooks';

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
}

interface FarmerContextValue {
  farms: FarmRecord[];
  farmsLoading: boolean;
  farmsError: string | null;
  selectedFarmId: string;
  selectedFarm: FarmRecord | null;
  setSelectedFarmId: (id: string) => void;
  reloadFarms: () => Promise<void>;
  notifications: NotificationItem[];
  unreadCount: number;
  reloadNotifications: () => Promise<void>;
}

const FarmerContext = createContext<FarmerContextValue>({
  farms: [],
  farmsLoading: false,
  farmsError: null,
  selectedFarmId: '',
  selectedFarm: null,
  setSelectedFarmId: () => {},
  reloadFarms: async () => {},
  notifications: [],
  unreadCount: 0,
  reloadNotifications: async () => {},
});

export function useFarmerContext() {
  return useContext(FarmerContext);
}

export function FarmerProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [farmsError, setFarmsError] = useState<string | null>(null);
  const [selectedFarmId, setSelectedFarmIdState] = useState<string>('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const setSelectedFarmId = useCallback((id: string) => {
    setSelectedFarmIdState(id);
    if (typeof window !== 'undefined') {
      if (id) localStorage.setItem('agro_selected_farm_id', id);
      else localStorage.removeItem('agro_selected_farm_id');
    }
  }, []);

  const reloadFarms = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setFarmsLoading(true);
      const data = (await apiService.getFarms()) as FarmRecord[];
      const list = Array.isArray(data) ? data : [];
      setFarms(list);
      setFarmsError(null);
      setSelectedFarmIdState((prev) => {
        if (prev && list.some((f) => f.id === prev)) return prev;
        const stored = typeof window !== 'undefined' ? localStorage.getItem('agro_selected_farm_id') : null;
        if (stored && list.some((f) => f.id === stored)) return stored;
        if (user?.defaultFarmId && list.some((f) => f.id === user.defaultFarmId)) return user.defaultFarmId;
        return list[0]?.id || '';
      });
    } catch (err) {
      setFarmsError(err instanceof Error ? err.message : 'Unable to load farms');
    } finally {
      setFarmsLoading(false);
    }
  }, [isAuthenticated, user?.defaultFarmId]);

  const reloadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = (await apiService.getNotifications()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // ignore non-fatal notification poll failure
    }
  }, [isAuthenticated]);

  useEffect(() => {
    reloadFarms();
    reloadNotifications();
  }, [reloadFarms, reloadNotifications]);

  const selectedFarm = farms.find((f) => f.id === selectedFarmId) || null;

  return (
    <FarmerContext.Provider
      value={{
        farms,
        farmsLoading,
        farmsError,
        selectedFarmId,
        selectedFarm,
        setSelectedFarmId,
        reloadFarms,
        notifications,
        unreadCount,
        reloadNotifications,
      }}
    >
      {children}
    </FarmerContext.Provider>
  );
}
