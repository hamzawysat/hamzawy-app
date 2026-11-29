import React, { useContext } from 'react';
import { View, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../../theme/styles';
import { Button, Field } from '../../components/FormControls';
import Text from '../../components/AppText';
import { AppPreferencesContext } from '../../context/AppPreferencesContext';
export function SupportScreen({ session, screenHistoryRef, screenRef, setScreenState, setSupportCase, supportSubject, setSupportSubject, supportDraft, setSupportDraft, startSupportCase, supportCases, openSupportCase, supportCase, dateLabel, sendSupportMessage, supportLoading }) {
const { darkMode = false, language = 'ar' } = useContext(AppPreferencesContext);
const en = language === 'en';
return <SafeAreaView style={[styles.supportSafe,darkMode&&{backgroundColor:'#10131B'}]}>
      <View style={[styles.headerRow, { paddingHorizontal: 16, paddingVertical: 14, borderBottomColor: darkMode ? '#344155' : '#E5E9F2' }]}><View style={styles.flex}><Text style={[styles.title, { color: darkMode ? '#F1F5F9' : '#101F9B' }]}>{en?'SATVIEW Support':'دعم ساتڤيو'}</Text><Text style={{ color: darkMode ? '#B8C4D6' : '#71809A', fontSize: 11, fontWeight: '700', textAlign: en ? 'left' : 'right', marginTop: 2 }}>{en?'We are here to help':'إحنا هنا لمساعدتك'}</Text></View><Button title={en?"Back":"رجوع"} secondary onPress={() => { screenHistoryRef.current.pop(); const target = session.role === 'client' ? 'client' : 'technician'; screenRef.current = target; setScreenState(target); setSupportCase(null); }} /></View>
      <ScrollView contentContainerStyle={[styles.supportPage,darkMode&&{backgroundColor:'#10131B'}]}>
        <View style={[styles.formCard,darkMode&&{backgroundColor:'#202838',borderColor:'#344155'}]}><Text style={styles.cardTitlePremium}>{en?'New conversation':'محادثة جديدة'}</Text><Field label={en?"Issue subject":"عنوان المشكلة"} value={supportSubject} onChangeText={setSupportSubject} /><Field label={en?"Your message":"رسالتك"} value={supportDraft} onChangeText={setSupportDraft} returnKeyType="send" onSubmitEditing={startSupportCase} blurOnSubmit /><Button title={en?"Send and open support chat":"إرسال وفتح محادثة الدعم"} onPress={startSupportCase} disabled={supportLoading} /></View>
        {supportCases.map(item => <TouchableOpacity key={String(item._id)} onPress={() => openSupportCase(item)} style={[styles.dataCard,darkMode&&{backgroundColor:'#202838',borderColor:'#344155'}]}><Text style={styles.cardTitleSmall}>{item.subject || (en?'General inquiry':'استفسار عام')}</Text><Text style={styles.detail}>{dateLabel(item.lastMessageAt || item.createdAt)}</Text></TouchableOpacity>)}
        {supportCase ? <View style={[styles.chatPanelPremium,darkMode&&{backgroundColor:'#202838',borderColor:'#344155'}]}><Text style={styles.sectionTitleSmall}>{supportCase.subject || (en?'Support conversation':'محادثة الدعم')}</Text>{(supportCase.messages || []).map((message, index) => <View key={String(message._id || index)} style={styles.chatMessage}><Text style={styles.detailSmall}>{message.senderRole === 'admin' ? (en?'SATVIEW Support':'دعم ساتڤيو') : (en?'You':'أنت')} • {dateLabel(message.createdAt)}</Text><Text style={styles.chatMessageText}>{message.text}</Text></View>)}<Field label={en?"Write your reply":"اكتب ردك"} value={supportDraft} onChangeText={setSupportDraft} returnKeyType="send" onSubmitEditing={() => sendSupportMessage(false)} blurOnSubmit /><Button title={en?"Send":"إرسال"} onPress={() => sendSupportMessage(false)} /></View> : null}
      </ScrollView>
    </SafeAreaView>;
}
