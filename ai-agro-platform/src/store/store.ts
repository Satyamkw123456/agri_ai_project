import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import weatherReducer from './weatherSlice';
import i18nReducer from './i18nSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    weather: weatherReducer,
    i18n: i18nReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
