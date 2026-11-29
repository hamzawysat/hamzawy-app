import React, { useContext } from 'react';
import { AppPreferencesContext } from '../context/AppPreferencesContext';
import Text, { localizeText } from './AppText';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { styles } from '../theme/styles';
import { COLORS } from '../theme/colors';
function Button({ title, onPress, secondary = false, danger = false, logout = false, disabled = false }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const darkText = darkMode ? { color: '#F1F5F9' } : null;
  if (logout) {
    return <TouchableOpacity disabled={disabled} onPress={onPress} activeOpacity={0.82} style={[styles.logoutButton, disabled && styles.disabledButton]}>
      <LinearGradient colors={['#FFF1F2', '#FECACA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logoutGradient}>
        <Text style={[styles.logoutButtonText,darkText,{textAlign:language==='en'?'left':'center'}]}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>;
  }
  return <TouchableOpacity disabled={disabled} onPress={onPress} activeOpacity={0.85} style={[styles.button, danger ? styles.buttonDanger : secondary ? styles.buttonSecondary : styles.buttonPrimary, disabled && styles.disabledButton]}>
    <Text style={[styles.buttonText, danger ? styles.buttonDangerText : secondary ? styles.buttonSecondaryText : styles.buttonPrimaryText, darkMode && !danger && !secondary && { color: '#FFFFFF' }, darkMode && secondary && { color: '#E2E8F0' }, {textAlign:language==='en'?'left':'center'}]}>{title}</Text>
  </TouchableOpacity>;
}
function Field({ label, value, onChangeText, placeholder, secureTextEntry = false, keyboardType = 'default', multiline = false, autoCapitalize = 'none', returnKeyType = 'default', returnKeyLabel, onSubmitEditing, blurOnSubmit = false, inputRef }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  return <View style={styles.fieldWrap}>
    <Text style={[styles.fieldLabel,darkMode && {color:'#E2E8F0'},{textAlign:language==='en'?'left':'right'}]}>{label}</Text>
    <TextInput ref={inputRef} value={value} onChangeText={onChangeText} placeholder={localizeText(placeholder || label, language)} placeholderTextColor={darkMode?'#94A3B8':COLORS.placeholder}
      secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize={autoCapitalize}
      multiline={multiline} returnKeyType={returnKeyType} returnKeyLabel={returnKeyLabel} onSubmitEditing={onSubmitEditing} blurOnSubmit={blurOnSubmit} textAlign={language==='en'?'left':'right'} style={[styles.input, multiline && styles.multiline, darkMode && {backgroundColor:'#151C29',borderColor:'#344155',color:'#F1F5F9'}]} />
  </View>;
}
export { Button, Field };
