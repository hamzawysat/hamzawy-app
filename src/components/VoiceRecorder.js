import React, { useContext, useEffect, useRef, useState } from 'react';
import { AppPreferencesContext } from '../context/AppPreferencesContext';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { styles } from '../theme/styles';
function VoiceRecorder({ value, onChange, disabled }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const en = language === 'en';
  const tr = (ar, english) => en ? english : ar;
  const [recording, setRecording] = useState(null);
  const recordingRef = useRef(null);
  const [recordingNow, setRecordingNow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef(null);
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);
  async function stopPreview() {
    if (sound) { try { await sound.stopAsync(); await sound.unloadAsync(); } catch (_) {} setSound(null); }
    setPlaying(false);
  }
  async function startRecording() {
    if (disabled || recordingNow || busy) return;
    try {
      setBusy(true);
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) { Alert.alert(tr('السماح بالميكروفون','Microphone permission'), tr('اسمح للتطبيق باستخدام الميكروفون لتسجيل وصف الطلب.','Allow the app to use the microphone to record your service description.')); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const created = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = created.recording; setRecording(created.recording); setRecordingNow(true); setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds(current => {
          if (current >= 29) { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null; finishRecording(); return 30; }
          return current + 1;
        });
      }, 1000);
    } catch (error) { Alert.alert(tr('تعذر بدء التسجيل','Could not start recording'), error?.message || tr('راجع إذن الميكروفون وحاول مرة أخرى.','Check microphone permission and try again.')); }
    finally { setBusy(false); }
  }
  async function finishRecording() {
    const active = recordingRef.current;
    if (!active || busy) return;
    setBusy(true);
    try {
      if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null;
      recordingRef.current = null; setRecording(null); setRecordingNow(false);
      await active.stopAndUnloadAsync();
      const uri = active.getURI();
      if (!uri) throw new Error(tr('لم يتم حفظ التسجيل؛ حاول مرة أخرى.','Recording was not saved; please try again.'));
      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists || !info.size || info.size > 360000) throw new Error(tr('التسجيل كبير أو فارغ؛ سجّل وصفًا أقصر.','Recording is too large or empty; record a shorter description.'));
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      if (!base64) throw new Error(tr('التسجيل فارغ؛ حاول مرة أخرى.','Recording is empty; please try again.'));
      onChange('data:audio/mp4;base64,' + base64);
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
    } catch (error) { onChange(''); Alert.alert(tr('تعذر حفظ التسجيل','Could not save recording'), error?.message || tr('حاول تسجيل الوصف مرة أخرى.','Please record the description again.')); }
    finally { setRecordingNow(false); setBusy(false); }
  }
  async function previewRecording() {
    if (!value || busy || recordingNow) return;
    if (playing) { await stopPreview(); return; }
    try {
      setBusy(true); await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const created = await Audio.Sound.createAsync({ uri: value }, { shouldPlay: true });
      setSound(created.sound); setPlaying(true);
      created.sound.setOnPlaybackStatusUpdate(status => { if (status.didJustFinish) { created.sound.unloadAsync().catch(() => {}); setSound(null); setPlaying(false); } });
    } catch (error) { Alert.alert(tr('تعذر تشغيل التسجيل','Could not play recording'), error?.message || tr('حاول مرة أخرى.','Please try again.')); }
    finally { setBusy(false); }
  }
  return <View style={[styles.voiceRecorderBox,darkMode&&{backgroundColor:'#202838',borderColor:'#344155'}]}>
    <Text style={[styles.voiceRecorderTitle,darkMode&&{color:'#F1F5F9'}]}>{tr('🎙️ وصف الطلب بالتسجيل الصوتي (اختياري)','🎙️ Voice description (optional)')}</Text>
    <Text style={[styles.voiceRecorderHint,darkMode&&{color:'#B8C4D6'}]}>{tr('تقدر تسجّل وصفك بدل الكتابة أو تضيفه مع الوصف المكتوب. الحد الأقصى 30 ثانية.','Record your description instead of typing, or add it to written details. Maximum 30 seconds.')}</Text>
    {recordingNow ? <Text style={[styles.voiceRecorderTimer,darkMode&&{color:'#AFC1FF'}]}>{tr('جاري التسجيل: ','Recording: ')}{seconds} {tr('ثانية','seconds')}</Text> : null}
    <View style={styles.voiceRecorderActions}>
      {recordingNow
        ? <TouchableOpacity style={[styles.voiceActionButton, styles.voiceStopButton]} onPress={finishRecording} disabled={busy}><Text style={styles.voiceActionText}>{busy ? tr('جارٍ الحفظ...','Saving...') : tr('⏹ إيقاف وحفظ','⏹ Stop & save')}</Text></TouchableOpacity>
        : <TouchableOpacity style={[styles.voiceActionButton, styles.voiceRecordButton]} onPress={startRecording} disabled={disabled || busy}><Text style={styles.voiceActionText}>{busy ? tr('لحظة...','Please wait...') : value ? tr('🔁 تسجيل من جديد','🔁 Record again') : tr('🔴 بدء التسجيل','🔴 Start recording')}</Text></TouchableOpacity>}
      {value && !recordingNow ? <TouchableOpacity style={[styles.voiceActionButton, styles.voiceListenButton]} onPress={previewRecording} disabled={busy}><Text style={styles.voiceActionText}>{playing ? tr('⏸ إيقاف الاستماع','⏸ Stop playback') : tr('▶️ سماع التسجيل','▶️ Play recording')}</Text></TouchableOpacity> : null}
      {value && !recordingNow ? <TouchableOpacity style={[styles.voiceActionButton, styles.voiceDeleteButton]} onPress={() => { stopPreview(); onChange(''); setSeconds(0); }} disabled={busy}><Text style={styles.voiceActionText}>{tr('🗑 حذف','🗑 Delete')}</Text></TouchableOpacity> : null}
    </View>
    {value && !recordingNow ? <Text style={[styles.voiceRecorderSaved,darkMode&&{color:'#86EFAC'}]}>{tr('✓ التسجيل جاهز للإرسال','✓ Recording ready to send')}</Text> : null}
  </View>;
}
export default VoiceRecorder;
