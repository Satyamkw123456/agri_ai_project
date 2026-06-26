import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface I18nState {
  language: 'en-IN' | 'hi-IN' | 'mr-IN';
}

const initialState: I18nState = {
  language: 'en-IN',
};

const i18nSlice = createSlice({
  name: 'i18n',
  initialState,
  reducers: {
    setLanguage: (state, action: PayloadAction<'en-IN' | 'hi-IN' | 'mr-IN'>) => {
      state.language = action.payload;
    },
  },
});

export const { setLanguage } = i18nSlice.actions;
export default i18nSlice.reducer;
