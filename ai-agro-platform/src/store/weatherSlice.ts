import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface WeatherState {
  lat: number | null;
  lon: number | null;
  permissionStatus: 'prompt' | 'granted' | 'denied' | 'loading';
  error: string | null;
}

const initialState: WeatherState = {
  lat: null,
  lon: null,
  permissionStatus: 'loading',
  error: null,
};

const weatherSlice = createSlice({
  name: 'weather',
  initialState,
  reducers: {
    setLocation(state, action: PayloadAction<{ lat: number; lon: number }>) {
      state.lat = action.payload.lat;
      state.lon = action.payload.lon;
      state.permissionStatus = 'granted';
      state.error = null;
    },
    setLocationError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.permissionStatus = 'denied';
    },
    setPermissionStatus(state, action: PayloadAction<WeatherState['permissionStatus']>) {
      state.permissionStatus = action.payload;
    },
  },
});

export const { setLocation, setLocationError, setPermissionStatus } = weatherSlice.actions;
export default weatherSlice.reducer;
