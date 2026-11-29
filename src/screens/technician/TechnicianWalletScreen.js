import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { api } from '../../services/api';
import { COLORS } from '../../theme/colors';
import { styles } from '../../theme/styles';
import { Button, Field } from '../../components/FormControls';

function transactionLabel(type) {
  return ({ technician_settlement: 'مستحقات تنفيذ طلب', commission: 'عمولة المنصة', topup: 'شحن محفظة', admin_adjustment: 'تسوية إدارية', refund: 'استرداد', referral_reward: 'مكافأة دعوة' })[type] || 'حركة مالية';
}

const METHODS = [
  { id: 'vodafone_cash', label: 'فودافون كاش' },
  { id: 'orange_cash', label: 'أورنج كاش' },
  { id: 'etisalat_cash', label: 'اتصالات كاش' },
  { id: 'we_cash', label: 'WE Pay' }
];

export default function TechnicianWalletScreen({ session, user, transferNumbers, topup, setTopup, submitTopup, onBalanceChange, darkMode = false, language = 'ar' }) {
  const dark = Boolean(darkMode);
  const isEnglish = language === 'en';
  const tr = (ar, en) => isEnglish ? en : ar;
  const [tab, setTab] = useState('topup');
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true); setError('');
    try {
      const result = await api('/fanni/wallet/history', { token: session.token });
      const history = Array.isArray(result.history) ? result.history : Array.isArray(result.requests) ? result.requests : Array.isArray(result.items) ? result.items : [];
      const entries = Array.isArray(result.transactions) ? result.transactions : [];
      setRequests(history);
      setTransactions(entries);
    } catch (e) { setError(e.message || 'تعذر تحميل سجل المحفظة.'); }
    finally { setLoading(false); }
  }, [session?.token]);

  useEffect(() => { load(); }, [load]);

  const handleTopup = async () => {
    if (submitting || !submitTopup) return;
    setSubmitting(true);
    try { await submitTopup(); } finally { setSubmitting(false); }
  };

  const copy = async number => {
    try { await Clipboard.setStringAsync(number); }
    catch (_) {}
  };

  const validTransferNumbers = [1, 2]
    .map(index => String(transferNumbers?.['walletPhone' + index] || '').trim())
    .filter(number => /^01[0-9]{9}$/.test(number));

  return (
    <ScrollView style={dark ? { backgroundColor: '#10131B' } : undefined} contentContainerStyle={[styles.technicianPage, dark && { backgroundColor: '#10131B' }]} showsVerticalScrollIndicator={false}>
      <View style={[styles.walletCard, { backgroundColor: dark ? '#202D48' : '#101F9B', borderColor: dark ? '#344155' : '#101F9B', borderRadius: 23, padding: 19, shadowColor: '#07136E', shadowOpacity: 0.2, shadowRadius: 14, elevation: 5 }]}>
        <Text style={[styles.walletTitle, { color: '#DCE5FF' }]}>{tr(tr('محفظة ساتڤيو','SATVIEW Wallet'),'SATVIEW Wallet')}</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800', textAlign: 'right', marginTop: 5 }}>{tr(tr('رصيدك الحالي','Current balance'),'Current balance')}</Text>
        <Text style={styles.walletAmount}>{Number(user?.walletBalance || user?.balance || 0).toLocaleString('ar-EG')} جنيه</Text>
        <Button title={loading ? 'جاري التحديث...' : 'تحديث الرصيد والسجل'} secondary onPress={load} disabled={loading} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginVertical: 10 }}>
        {[{ id: 'topup', label: 'شحن المحفظة' }, { id: 'requests', label: tr('طلبات الشحن','Top-up requests') }, { id: 'transactions', label: 'سجل العمليات' }].map(item =>
          <TouchableOpacity key={item.id} onPress={() => setTab(item.id)} style={{ flex: 1, minHeight: 48, justifyContent: 'center', padding: 7, borderRadius: 14, borderWidth: 1, borderColor: tab === item.id ? '#101F9B' : '#E5E9F2', backgroundColor: tab === item.id ? '#101F9B' : COLORS.white }}>
            <Text style={{ color: tab === item.id ? COLORS.white : COLORS.text, fontSize: 10, fontWeight: '900', textAlign: 'center' }}>{item.label}</Text>
          </TouchableOpacity>)}
      </View>
      {error ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}><Text style={styles.errorText}>{error}</Text></View> : null}
      {loading ? <ActivityIndicator color={COLORS.navy} /> : null}
      {tab === 'topup' ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}>
        <Text style={[styles.cardTitlePremium, dark && { color: '#E8EEF8' }]}>{tr(tr('أرقام التحويل المعتمدة','Approved transfer numbers'),'Approved transfer numbers')}</Text>
        {validTransferNumbers.length ? validTransferNumbers.map((number, index) =>
          <View key={number + '-' + index} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, marginTop: 8 }}>
            <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>{number}</Text>
            <Button title="نسخ الرقم" secondary onPress={() => copy(number)} />
          </View>
        ) : <Text style={[styles.detail, { marginTop: 8 }]}>{tr(tr('أرقام التحويل غير متاحة حاليًا. تواصل مع خدمة العملاء قبل التحويل.','Transfer numbers are currently unavailable. Contact support before transferring.'),'Transfer numbers are currently unavailable. Contact support before transferring.')}</Text>}
        <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{tr(tr('راجع الرقم وبيانات التحويل قبل إرسال أي مبلغ. طلب الشحن يحتاج مراجعة الإدارة.','Check the number and transfer details before sending money. Top-up requests require admin review.'),'Check the number and transfer details before sending money. Top-up requests require admin review.')}</Text>
        <Field label="مبلغ الشحن بالجنيه" value={topup.amount} onChangeText={value => setTopup(current => ({ ...current, amount: value }))} keyboardType="numeric" />
        <Field label="رقم الهاتف المحوّل منه" value={topup.fromPhone} onChangeText={value => setTopup(current => ({ ...current, fromPhone: value }))} keyboardType="phone-pad" />
        <Text style={[styles.sectionTitle, dark && { color: '#E8EEF8' }]}>{tr(tr('نوع المحفظة المحوَّل منها','Source wallet type'),'Source wallet type')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {METHODS.map(item => <TouchableOpacity key={item.id} onPress={() => setTopup(current => ({ ...current, method: item.id }))} style={{ padding: 9, borderRadius: 9, borderWidth: 1, borderColor: topup.method === item.id ? COLORS.navy : COLORS.border, backgroundColor: topup.method === item.id ? '#EEF2FF' : COLORS.white }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.text }}>{item.label}</Text>
          </TouchableOpacity>)}
        </View>
        <Field label="الكود المرجعي للتحويل (اختياري)" value={topup.reference} onChangeText={value => setTopup(current => ({ ...current, reference: value }))} />
        <View style={styles.walletNotice}>
          <Text style={styles.walletNoticeTitle}>{tr(tr('⚠️ تنويه بخصوص التحويلات','⚠️ Transfer notice'),'⚠️ Transfer notice')}</Text>
          <Text style={styles.walletNoticeText}>{tr(tr('نقبل التحويل من محفظة إلكترونية إلى محفظة إلكترونية، أو من إنستا باي إلى محفظة إلكترونية فقط.','We accept wallet-to-wallet transfers or InstaPay-to-wallet transfers only.'),'We accept wallet-to-wallet transfers or InstaPay-to-wallet transfers only.')}</Text>
          <Text style={styles.walletNoticeEmphasis}>{tr(tr('لا نقبل التحويل من إنستا باي إلى إنستا باي.','InstaPay-to-InstaPay transfers are not accepted.'),'InstaPay-to-InstaPay transfers are not accepted.')}</Text>
        </View>
        {String(user?.status || '').trim() !== 'معتمد' ? <Text style={{ color: COLORS.amber800, fontSize: 11, fontWeight: '800', marginTop: 8 }}>{tr(tr('شحن المحفظة متاح بعد اعتماد حسابك من الإدارة.','Wallet top-ups are available after your account is approved by admin.'),'Wallet top-ups are available after your account is approved by admin.')}</Text> : null}<Button title={submitting ? 'جاري إرسال طلب الشحن...' : 'إرسال طلب شحن'} onPress={handleTopup} disabled={submitting || String(user?.status || '').trim() !== 'معتمد'} />
      </View> : null}
      {tab === 'requests' ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}>
        <Text style={[styles.cardTitlePremium, dark && { color: '#E8EEF8' }]}>{tr(tr('طلبات الشحن','Top-up requests'),'Top-up requests')}</Text>
        {requests.length ? requests.map((item, index) => <View key={String(item._id || index)} style={{ paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderColor: COLORS.border }}>
          <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>{Number(item.amount || 0).toLocaleString('ar-EG')} جنيه • {item.status || 'قيد المراجعة'}</Text>
          <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{item.senderNumber || item.fromPhone || item.phone || ''} • {METHODS.find(method => method.id === item.method)?.label || 'تحويل محفظة'}</Text>
          {item.reference || item.referenceCode ? <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>الكود المرجعي: {item.reference || item.referenceCode}</Text> : null}
          {item.createdAt ? <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>{new Date(item.createdAt).toLocaleString('ar-EG')}</Text> : null}
        </View>) : <Text style={[styles.emptyText, dark && { color: '#E8EEF8' }]}>{tr(tr('لا توجد طلبات شحن سابقة.','No previous top-up requests.'),'No previous top-up requests.')}</Text>}
      </View> : null}
      {tab === 'transactions' ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}>
        <Text style={[styles.cardTitlePremium, dark && { color: '#E8EEF8' }]}>{tr(tr('سجل الحركات المالية','Transaction history'),'Transaction history')}</Text>
        {transactions.length ? transactions.map((item, index) => <View key={String(item._id || index)} style={{ paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderColor: COLORS.border }}>
          <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>{transactionLabel(item.type)} • <Text style={{ color: Number(item.amount) >= 0 ? COLORS.greenDark : COLORS.red }}>{Number(item.amount || 0) > 0 ? '+' : ''}{item.amount ?? '—'} ج</Text></Text>
          <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{item.description || ''}</Text>{item.referralNumber ? <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>رقم الدعوة: {item.referralNumber}</Text> : null}
          {item.createdAt ? <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>{new Date(item.createdAt).toLocaleString('ar-EG')}</Text> : null}
        </View>) : <Text style={[styles.emptyText, dark && { color: '#E8EEF8' }]}>{tr(tr('لا توجد حركات مالية مسجلة حتى الآن.','No transactions recorded yet.'),'No transactions recorded yet.')}</Text>}
      </View> : null}
    </ScrollView>
  );
}
