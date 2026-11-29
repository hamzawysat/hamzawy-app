import React, { useContext, useEffect, useState } from 'react';
import { AppPreferencesContext } from '../../context/AppPreferencesContext';
import { View } from 'react-native';
import Text, { localizeText } from '../../components/AppText';
import { api } from '../../services/api';
import { COLORS } from '../../theme/colors';
import { styles } from '../../theme/styles';

export default function PublicContentBanner({ role = 'client' }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const en = language === 'en';
  const tr = (ar, english) => en ? english : ar;
  const palette = { text: darkMode ? '#F1F5F9' : COLORS.navy, muted: darkMode ? '#B8C4D6' : '#64748B', border: darkMode ? '#344155' : COLORS.border, card: darkMode ? '#202838' : '#FFFFFF' };
  const audienceRole = role === 'fanni' ? 'fanni' : 'client';
  const [content, setContent] = useState({ maintenance: false, maintenanceMessage: '', announcement: '', faqs: [] });

  useEffect(() => {
    let active = true;
    api(`/content?role=${audienceRole}`).then(result => {
      if (!active) return;
      setContent({
        maintenance: Boolean(result.maintenance),
        maintenanceMessage: String(result.maintenanceMessage || ''),
        announcement: String(result.announcement || ''),
        faqs: Array.isArray(result.faqs) ? result.faqs : []
      });
    }).catch(() => {});
    return () => { active = false; };
  }, [audienceRole]);

  const hasVisibleContent = content.maintenance || content.announcement.trim() || content.faqs.length;
  if (!hasVisibleContent) return null;
  return (
    <View style={{ marginHorizontal: 14, marginTop: 8, gap: 8 }}>
      {content.maintenance ? <View style={[styles.dataCard, { backgroundColor: darkMode ? '#3A3020' : '#FFFAEA', borderColor: darkMode ? '#80652D' : '#F9DF91' }]}><Text style={{ color: '#704900', fontSize: 12, fontWeight: '900' }}>{tr('النظام في وضع الصيانة: ','System maintenance: ')}{localizeText(content.maintenanceMessage, language) || tr('الخدمة متوقفة مؤقتًا. حاول لاحقًا.','Service is temporarily unavailable. Please try later.')}</Text></View> : null}
      {content.announcement.trim() ? <View style={[styles.dataCard, { backgroundColor: darkMode ? '#252F43' : '#EEF2FF', borderColor: darkMode ? '#43516B' : '#C7D2FE' }]}><Text style={{ color: palette.text, fontSize: 12, fontWeight: '800', lineHeight: 21 }}>{localizeText(content.announcement, language)}</Text></View> : null}
      {content.faqs.length ? <View style={[styles.dataCard,{backgroundColor:palette.card,borderColor:palette.border}]}><Text style={[styles.cardTitleSmall,{color:palette.text}]}>{tr('الأسئلة الشائعة','Frequently asked questions')}</Text>{content.faqs.map((item, index) => <View key={String(item._id || index)} style={{ paddingTop: 9, marginTop: 9, borderTopWidth: index ? 1 : 0, borderColor: palette.border }}><Text style={[styles.detailBold,{color:palette.text,textAlign:en?'left':'right'}]}>{localizeText(item.question || '', language)}</Text><Text style={[styles.detail,{color:palette.muted,textAlign:en?'left':'right'}]}>{localizeText(item.answer || '', language)}</Text></View>)}</View> : null}
    </View>
  );
}
