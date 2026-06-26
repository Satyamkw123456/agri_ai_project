'use client';

import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { fetchProfile } from '@/store/authSlice';
import { useAppDispatch } from '@/store/hooks';
import '@/utils/i18n'; // Initialize i18n

function AppInit({ children }: { children: React.ReactNode }) {
    const dispatch = useAppDispatch();
    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (token) dispatch(fetchProfile());
    }, [dispatch]);
    return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <Provider store={store}>
            <AppInit>{children}</AppInit>
        </Provider>
    );
}
