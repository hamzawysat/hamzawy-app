import React, { useContext } from 'react';
import { TextInput as NativeTextInput } from 'react-native';
import { AppPreferencesContext } from '../context/AppPreferencesContext';

export default function AppTextInput({ style, placeholderTextColor, textAlign, ...props }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  return <NativeTextInput
    {...props}
    textAlign={language === 'en' ? 'left' : (textAlign || 'right')}
    placeholderTextColor={placeholderTextColor || (darkMode ? '#94A3B8' : '#8A94A6')}
    style={[style, darkMode && { backgroundColor: '#151C29', borderColor: '#344155', color: '#F1F5F9' }]}
  />;
}
