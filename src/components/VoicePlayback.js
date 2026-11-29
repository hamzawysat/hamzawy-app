import React, { useContext, useEffect, useState } from 'react';
import { AppPreferencesContext } from '../context/AppPreferencesContext';
import { Text, TouchableOpacity, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { getApiUrl } from '../services/api';
import { styles } from '../theme/styles';
function VoicePlayback({ orderSN, token, hasVoiceRecording }) {
  const { language = 'ar' } = useContext(AppPreferencesContext);
  const en = language === 'en';
  const tr = (ar, english) => en ? english : ar;
  const [sound, setSound] = useState(null);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { if (sound) sound.unloadAsync().catch(() => {}); }, [sound]);
  async function togglePlayback() {
    if (!hasVoiceRecording || loading) return;
    if (playing && sound) { try { await sound.stopAsync(); await sound.unloadAsync(); } catch (_) {} setSound(null); setPlaying(false); return; }
    try {
      setLoading(true); await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const uri = await getApiUrl('/orders/' + encodeURIComponent(String(orderSN)) + '/voice');
      const created = await Audio.Sound.createAsync({ uri, headers: { Authorization: 'Bearer ' + token } }, { shouldPlay: true });
      setSound(created.sound); setPlaying(true);
      created.sound.setOnPlaybackStatusUpdate(status => { if (status.didJustFinish) { created.sound.unloadAsync().catch(() => {}); setSound(null); setPlaying(false); } });
    } catch (error) { Alert.alert(tr('تعذر تشغيل وصف العميل','Could not play customer recording'), error?.message || tr('تأكد من اتصال الإنترنت وحاول مرة أخرى.','Check your internet connection and try again.')); }
    finally { setLoading(false); }
  }
  if (!hasVoiceRecording) return null;
  return <TouchableOpacity style={[styles.voicePlaybackButton, (loading || !orderSN || !token) && { opacity: 0.6 }]} onPress={togglePlayback} disabled={loading || !orderSN || !token}>
    <Text style={styles.voicePlaybackText}>{loading ? loading ? tr('⏳ جارٍ تحميل التسجيل...','⏳ Loading recording...') : playing ? tr('⏹ إيقاف تسجيل العميل','⏹ Stop customer recording') : tr('🔊 استمع إلى وصف العميل الصوتي','🔊 Play customer voice description')}</Text>
  </TouchableOpacity>;
}
export default VoicePlayback;
