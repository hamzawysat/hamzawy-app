import React, { useCallback, useContext, useEffect, useState } from 'react';
import { AppPreferencesContext } from '../../context/AppPreferencesContext';
import { Alert, Animated, Easing, Share, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { api } from '../../services/api';
import { COLORS } from '../../theme/colors';
import { styles } from '../../theme/styles';

export function ReferralPromo({ children, onPress, style, session, kind }) {
  const [enabled, setEnabled] = useState(null);
  useEffect(() => {
    let active = true;
    if (!session?.token || !['client', 'fanni'].includes(kind)) {
      setEnabled(true);
      return () => { active = false; };
    }
    setEnabled(null);
    api('/referrals/me/' + kind, { token: session.token })
      .then(result => { if (active) setEnabled(result?.enabled !== false); })
      .catch(() => { if (active) setEnabled(true); });
    return () => { active = false; };
  }, [session?.token, kind]);
  const pulse = React.useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.035, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse]);
  if (enabled !== true) return null;
  return <Animated.View style={{ transform: [{ scale: pulse }] }}>
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={style}>{children}</TouchableOpacity>
  </Animated.View>;
}

export default function ReferralCard({ session, kind, cardRef, expanded = false, onExpandedChange, showToggle = true }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const en = language === 'en';
  const tr = (ar, english) => en ? english : ar;
  const palette = { card: darkMode ? '#202838' : '#FFFFFF', text: darkMode ? '#F1F5F9' : COLORS.navy, muted: darkMode ? '#B8C4D6' : '#64748B', border: darkMode ? '#344155' : COLORS.border, surface: darkMode ? '#151C29' : '#F1F5F9' };
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isClient = kind === 'client';
  const title = isClient ? tr('ادعُ صديقك واكسب 50 جنيهًا','Invite a friend and earn EGP 50') : tr('ادعُ فنيًا واكسب 150 جنيهًا','Invite a technician and earn EGP 150');
  const load = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true); setError('');
    try {
      const result = await api('/referrals/me/' + (isClient ? 'client' : 'fanni'), { token: session.token });
      setData(result);
    } catch (e) { setError(e.message || tr('تعذر تحميل رابط الدعوة.','Could not load your referral link.')); }
    finally { setLoading(false); }
  }, [session?.token, isClient, en]);
  useEffect(() => { load(); }, [load]);
  const copy = async value => {
    if (!value) return;
    try { await Clipboard.setStringAsync(String(value)); Alert.alert(tr('تم النسخ','Copied'), tr('تم نسخ بيانات الدعوة.','Referral details copied.')); }
    catch (_) { Alert.alert(tr('تعذر النسخ','Copy failed'), String(value)); }
  };
  const share = async () => {
    if (!data?.url) return;
    const invitationMessage = isClient
      ? (() => {
          let referralUrl;
          try { referralUrl = new URL(String(data.url)); } catch (_) { return ''; }
          const referralCode = String(data.code || referralUrl.searchParams.get('ref') || '').trim().toUpperCase();
          if (!/^C-[A-F0-9]{24}-[A-F0-9]{12}$/.test(referralCode)) return '';
          referralUrl.pathname = '/client';
          referralUrl.search = '';
          referralUrl.searchParams.set('ref', referralCode);
          const registrationUrl = referralUrl.toString();
          const downloadUrl = new URL('/download', referralUrl.origin);
          downloadUrl.searchParams.set('ref', referralCode);
          return (en
            ? ['Try SATVIEW 📱','Every service starts with one step.','Satellite dish, receiver, CCTV and screen installation and maintenance in one place.','Request a service, compare offers from technicians, and choose what suits you.','Sign up here and get a welcome reward 🎁','','📝 Customer registration:',registrationUrl,'','📲 Download the app:',downloadUrl.toString()]
            : ['جرب SATVIEW 📱','كل خدمة تبدأ بخطوة.','تركيب وصيانة الدش والريسيفرات وكاميرات المراقبة والشاشات، في مكان واحد.','اطلب الخدمة، وهيوصلك عروض من فنيين مختلفين، وانت اختار براحتك اللي يناسبك.','سجل من هنا وخد مكافأة الترحيب 🎁','','📝 تسجيل عميل جديد:',registrationUrl,'','📲 تحميل التطبيق:',downloadUrl.toString()]
          ).join('\n');
        })()
      : (en ? 'Are you a satellite dish, CCTV or screen technician? 🛠️\nSATVIEW helps you find jobs. Register, receive requests and submit offers. Invite a technician friend who completes 3 jobs and earn an EGP 150 reward 🎁\n' : 'انت فني دش او كاميرات مراقبة او شاشات؟ 🛠️\nSATVIEW بتجيبلك شغل من غير ما تدور.\nسجل كفني، استقبل الطلبات، وقدم عرضك، واشتغل براحتك.\nولو جبت فني صاحبك، وسجل وكمل 3 شغلانات، تاخد 150 جنيه مكافأة 🎁\n') + data.url;
    if (!invitationMessage) { Alert.alert(tr('تعذر المشاركة','Could not share'), tr('كود الدعوة غير صالح. حدّث بيانات الدعوة وحاول مرة أخرى.','The referral code is invalid. Refresh your referral details and try again.')); return; }
    try { await Share.share({ message: invitationMessage }); }
    catch (e) { Alert.alert(tr('تعذر المشاركة','Could not share'), e.message || tr('حاول مرة أخرى.','Please try again.')); }
  };
  return <View ref={cardRef} collapsable={false} style={[styles.dataCard, { borderWidth: 1, borderColor: palette.border, backgroundColor: palette.card, marginTop: 12 }]}>
    <Text style={[styles.cardTitlePremium,{color:palette.text,textAlign:en?'left':'right'}]}>{title}</Text>
    {showToggle ? <TouchableOpacity onPress={() => onExpandedChange?.(!expanded)} accessibilityRole="button" style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: darkMode ? '#303B52' : '#EEF2FF', marginTop: 6 }}>
      <Text style={{ textAlign: 'center', color: palette.text, fontWeight: '900' }}>{expanded ? tr('إخفاء تفاصيل الدعوة ▲','Hide referral details ▲') : tr('عرض تفاصيل الدعوة ▼','Show referral details ▼')}</Text>
    </TouchableOpacity> : null}
    {expanded ? <>
    <Text style={[styles.detail, { fontSize: 14, lineHeight: 22, fontWeight: '700', color: palette.text }]}>{isClient ? tr('عن كل صديق جديد يسجل من رابط دعوتك ويكمل أول طلب، تحصل أنت وهو على 50 جنيهًا مكافأة.','Earn EGP 50 when a friend signs up with your link and completes their first order.') : tr('عن كل فني جديد يسجل من رابط دعوتك ويكمل 3 طلبات، تحصل أنت وهو على 150 جنيهًا مكافأة.','Earn EGP 150 when a technician signs up with your link and completes 3 jobs.')}</Text>
    {loading ? <Text style={styles.detail}>{tr('جاري تحميل رابط الدعوة...','Loading referral link...')}</Text> : null}
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
    {data?.enabled === false ? <Text style={styles.detail}>{tr('إنشاء دعوات جديدة متوقف حاليًا. الدعوات السابقة مستمرة في احتساب إنجازاتها.','New referrals are currently paused. Existing referrals will continue to count progress.')}</Text> : null}
    {data?.code && data?.enabled !== false ? <View style={{ padding: 10, borderRadius: 10, backgroundColor: palette.surface, marginTop: 8 }}>
      <Text style={styles.detailSmall}>{tr('كود دعوتك','Your referral code')}</Text>
      <Text selectable style={[styles.cardTitlePremium, { textAlign: 'center', letterSpacing: 1, color: palette.text }]}>{data.code}</Text>
      <TouchableOpacity onPress={() => copy(data.code)} style={{ padding: 10, borderRadius: 9, backgroundColor: darkMode ? '#303B52' : COLORS.white, marginTop: 6 }}><Text style={{ textAlign: 'center', color: palette.text, fontWeight: '900' }}>{tr('نسخ الكود','Copy code')}</Text></TouchableOpacity>
      <View style={{ alignItems: 'center', paddingVertical: 12, backgroundColor: darkMode ? '#303B52' : COLORS.white, borderRadius: 10, marginTop: 10 }}><QRCode value={data.url} size={164} backgroundColor="#FFFFFF" color="#0B1B3A" /><Text style={[styles.detailSmall, { marginTop: 8 }]}>{tr('امسح الباركود لفتح رابط الدعوة','Scan the QR code to open your referral link')}</Text></View>
      <Text style={[styles.detailSmall, { marginTop: 10 }]}>{tr('رابط الدعوة','Referral link')}</Text>
      <Text selectable style={styles.detail}>{data.url}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <TouchableOpacity onPress={() => copy(data.url)} style={{ flex: 1, padding: 11, borderRadius: 9, backgroundColor: darkMode ? '#303B52' : COLORS.white }}><Text style={{ textAlign: 'center', color: palette.text, fontWeight: '900' }}>{tr('نسخ الرابط','Copy link')}</Text></TouchableOpacity>
        <TouchableOpacity onPress={share} style={{ flex: 1, padding: 11, borderRadius: 9, backgroundColor: COLORS.navy }}><Text style={{ textAlign: 'center', color: COLORS.white, fontWeight: '900' }}>{tr('مشاركة','Share')}</Text></TouchableOpacity>
      </View>
    </View> : null}
    <Text style={[styles.detailSmall, { marginTop: 8 }]}>{tr('دعواتك: ','Your referrals: ')}{Number(data?.totals?.count || 0)} • {tr('المكتملة: ','Completed: ')}{Number(data?.totals?.completed || 0)}</Text>
    {Array.isArray(data?.referrals) && data.referrals.length ? <View style={{ marginTop: 8, gap: 7 }}>
      {data.referrals.map(item => <View key={String(item._id || item.number)} style={{ padding: 9, borderRadius: 9, borderWidth: 1, borderColor: COLORS.border, backgroundColor: palette.card }}>
        <Text style={styles.detailBold}>{item.number || 'دعوة'} • {(en ? { pending: 'Pending', in_progress: 'In progress', eligible: 'Eligible', completed: 'Completed', rejected: 'Rejected' } : { pending: 'معلقة', in_progress: 'قيد التقدم', eligible: 'مستحقة', completed: 'مكتملة', rejected: 'مرفوضة' })[item.status] || item.status || '—'}</Text>
        <Text style={styles.detailSmall}>{tr('الإنجاز: ','Progress: ')}{Number(item.completedCount || 0)} / {Number(item.requiredCount || (isClient ? 1 : 3))} • {tr('مكافأتك: ','Your reward: ')}{item.inviterReward?.paidAt ? tr('تم الصرف','Paid') : tr('لم تصرف','Unpaid')} • {tr('مكافأة المدعو: ','Invitee reward: ')}{item.inviteeReward?.paidAt ? tr('تم الصرف','Paid') : tr('لم تصرف','Unpaid')}</Text>
      </View>)}
    </View> : null}
    <TouchableOpacity onPress={load} disabled={loading} style={{ paddingVertical: 8 }}><Text style={{ textAlign: 'center', color: COLORS.navy, fontWeight: '900' }}>{tr('تحديث بيانات الدعوة','Refresh referral details')}</Text></TouchableOpacity>
    </> : <Text style={[styles.detail, { marginTop: 8, fontSize: 14, lineHeight: 22, fontWeight: '700', color: palette.text }]}>{isClient ? tr('عن كل صديق جديد يسجل من رابط دعوتك ويكمل أول طلب، تحصل أنت وهو على 50 جنيهًا مكافأة.','Earn EGP 50 when a friend signs up with your link and completes their first order.') : tr('كل فني جديد يسجل من رابطك ويكمل 3 طلبات يمنحك ويمنحه 150 جنيهًا مكافأة.','Earn EGP 150 when a technician signs up with your link and completes 3 jobs.')} {loading ? tr('جاري تحميل البيانات...','Loading data...') : ''}</Text>}
  </View>;
}
