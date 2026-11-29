import React from 'react';
import { View, Image, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../../theme/styles';
import { Button, Field } from '../../components/FormControls';
import AreaPicker from '../../components/AreaPicker';
import Text from '../../components/AppText';
export function AccountScreen({ appLanguage = 'ar', appDarkMode = false, session, clientData, techData, setScreen, beginProfileEdit, setRatingPrompt, getOrderSN, onLogout, embedded = false }) {
    const isEnglish = appLanguage === 'en';
    const tr = (ar, en) => isEnglish ? en : ar;
    const dark = appDarkMode;
    const palette = { page: dark ? '#10131B' : '#F4F8FC', card: dark ? '#202838' : '#FFFFFF', text: dark ? '#F1F5F9' : '#18324F', muted: dark ? '#B8C4D6' : '#64748B', border: dark ? '#344155' : '#E5EAF2' };
    const isClientAccount = session?.role === 'client';
    const history = isClientAccount ? clientData.orders : session?.role === 'fanni' ? techData.offers : [];
    const completedHistory = (history || []).filter(item => ['تم الانتهاء', 'مكتمل', 'مكتملة', 'completed', 'complete', 'finished'].includes(String(item.status || item.orderStatus || '').trim().toLowerCase()));
    const content = <>
      <View style={{ backgroundColor: dark ? '#202D48' : '#101F9B', borderRadius: 21, padding: 17, marginBottom: 10, shadowColor: '#07136E', shadowOpacity: 0.15, shadowRadius: 12, elevation: 4 }}>
        <Text style={{ color: '#DCE5FF', fontSize: 11, fontWeight: '800', textAlign: isEnglish ? 'left' : 'right' }}>{tr('حسابك على ساتڤيو','Your SATVIEW account')}</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900', textAlign: isEnglish ? 'left' : 'right', marginTop: 7 }}>{session?.user?.name || tr('أهلاً بيك','Welcome')}</Text>
        <Text style={{ color: '#E2E8FF', fontSize: 12, fontWeight: '700', textAlign: isEnglish ? 'left' : 'right', marginTop: 4 }}>{isClientAccount ? tr('حساب عميل','Customer account') : session?.role === 'fanni' ? tr('حساب فني','Technician account') : tr('حساب الإدارة','Admin account')}</Text>
      </View>
      {!embedded ? <Button title={tr('‹ رجوع','‹ Back')} secondary onPress={() => setScreen(session?.role === 'client' ? 'client' : session?.role === 'fanni' ? 'technician' : 'admin')} /> : null}
      {['client','fanni'].includes(session?.role) ? <Button title={appLanguage === 'en' ? "⚙️ App settings" : "⚙️ إعدادات التطبيق"} secondary onPress={() => setScreen('appSettings')} /> : null}
      <View style={[styles.dataCard,{backgroundColor:palette.card,borderColor:palette.border}]}>
        <Text style={[styles.sectionTitle,{color:palette.text,textAlign:isEnglish?'left':'right'}]}>{tr('بيانات الحساب','Account details')}</Text>
        <View style={styles.detailRow}><Text style={[styles.detailLabel,{color:palette.muted}]}>{tr('الاسم','Name')}</Text><Text style={[styles.detailValue,{color:palette.text}]}>{session?.user?.name || '—'}</Text></View>
        <View style={styles.detailRow}><Text style={[styles.detailLabel,{color:palette.muted}]}>{tr('رقم الهاتف','Phone number')}</Text><Text style={[styles.detailValue,{color:palette.text}]}>{session?.user?.phone || '—'}</Text></View>
        <View style={styles.detailRow}><Text style={[styles.detailLabel,{color:palette.muted}]}>{tr('نوع الحساب','Account type')}</Text><Text style={[styles.detailValue,{color:palette.text}]}>{isClientAccount ? tr('عميل','Customer') : session?.role === 'fanni' ? tr('فني','Technician') : tr('إدارة','Admin')}</Text></View>
        {session?.role === 'fanni' && session?.user?.walletBalance != null ? <View style={styles.detailRow}><Text style={styles.detailLabel}>الرصيد</Text><Text style={styles.detailValueGold}>{String(session.user.walletBalance)} جنيه</Text></View> : null}
      </View>
      {['client', 'fanni'].includes(session?.role) ? <Button title={tr('✏️ تعديل بياناتي','✏️ Edit my profile')} onPress={beginProfileEdit} /> : null}
      <Button title={tr('تغيير كلمة المرور','Change password')} onPress={() => setScreen('changePassword')} />
      { ['client', 'fanni'].includes(session?.role) && onLogout ? <View style={{ marginTop: 18 }}><Button title={tr('تسجيل الخروج','Log out')} secondary onPress={onLogout} /></View> : null}
      {['client', 'fanni'].includes(session?.role) ? <>
        <Text style={[styles.sectionTitle,{color:palette.text,textAlign:isEnglish?'left':'right'}]}>{tr('سجل الخدمات والتقييمات','Service & rating history')}</Text>
        {completedHistory.length ? completedHistory.map((item, index) => {
          const sn = getOrderSN(item);
          const alreadyRated = Boolean(item.myRating || item.clientRating || item.fanniRating || item.ratingByClient || item.ratingByFanni || (item.ratings || []).some(r => r.reviewerRole === session.role));
          const rating = item.myRating || item.clientRating || item.fanniRating || {};
          return <View key={sn || index} style={[styles.dataCard,{backgroundColor:palette.card,borderColor:palette.border}]}>
            <Text style={[styles.cardTitle,{color:palette.text}]}>{item.service || tr('خدمة','Service')} • {sn}</Text>
            <Text style={[styles.detail,{color:palette.muted}]}>{alreadyRated ? '★'.repeat(Math.max(0, Math.min(5, Number(rating.stars || rating.rating) || 0))) + ' ' + String(rating.stars || rating.rating || tr('تم التقييم','Rated')) : tr('لم يتم التقييم','Not rated')}</Text>
            {!alreadyRated ? <Button title={tr('تقييم العملية يدويًا','Rate this service')} secondary onPress={() => { setScreen(session.role === 'client' ? 'client' : 'technician'); setRatingPrompt({ role: session.role, order: item }); }} /> : null}
          </View>;
        }) : <Text style={[styles.detail,{color:palette.muted}]}>{tr('لا توجد عمليات مكتملة لعرضها حاليًا.','No completed services to show yet.')}</Text>}
      </> : null}
    </>;
    return embedded
      ? <View style={[styles.page,{backgroundColor:palette.page}]}>{content}</View>
      : <SafeAreaView style={[styles.safe,{backgroundColor:palette.page}]}><ScrollView contentContainerStyle={[styles.page,{backgroundColor:palette.page}]}>{content}</ScrollView></SafeAreaView>;
}

export function ProfileEditScreen({ appLanguage = 'ar', appDarkMode = false, session, techData, categories, areas, profileEditForm, setProfileEditForm, profileEditOpenCategory, setProfileEditOpenCategory, toggleProfileEditSpecialty, saveProfileEdits, setScreen }) {
    const isEnglish = appLanguage === 'en';
    const dark = appDarkMode;
    const palette = { page: dark ? '#10131B' : '#F4F8FC', card: dark ? '#202838' : '#FFFFFF', text: dark ? '#F1F5F9' : '#18324F', muted: dark ? '#B8C4D6' : '#64748B', border: dark ? '#344155' : '#E5EAF2' };
    const tr = (ar, en) => isEnglish ? en : ar;
    const isClientProfile = session?.role === 'client';
    const currentUser = session?.role === 'fanni' ? (techData.profile || session.user || {}) : (session?.user || {});
    const hasPendingTechEdit = session?.role === 'fanni' && Boolean(currentUser?.pendingProfileChange?.requestedAt);
    return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.page}>
      <Button title="‹ رجوع إلى حسابي" secondary onPress={() => setScreen('account')} />
      <Text style={styles.title}>تعديل بياناتي</Text>
      {isClientProfile ? <>
        <Field label="الاسم بالكامل" value={profileEditForm.name} onChangeText={value => setProfileEditForm(current => ({ ...current, name: value, error: '' }))} autoCapitalize="words" />
        <Field label="رقم الهاتف" value={profileEditForm.phone} onChangeText={value => setProfileEditForm(current => ({ ...current, phone: value, error: '' }))} keyboardType="phone-pad" />
        <Text style={[styles.detail,{color:palette.muted}]}>رقم الهاتف لازم يكون 11 رقمًا ويبدأ بـ 01، وما يكونش مسجل لحساب آخر.</Text>
      </> : <>
        <Field label="رقم الهاتف" value={profileEditForm.phone} onChangeText={value => setProfileEditForm(current => ({ ...current, phone: value, error: '' }))} keyboardType="phone-pad" />
        <Text style={styles.sectionTitle}>التخصصات والخدمات (اختياري)</Text>
        <Text style={[styles.detail,{color:palette.muted}]}>اختار من الخدمات الموجودة لو حابب تعدّل تخصصاتك، بحد أقصى 20 تخصصًا. لو ما غيّرتش الاختيارات هتفضل تخصصاتك الحالية زي ما هي.</Text>
        {categories.map(category => { const chosenCount = (category.services || []).filter(service => profileEditForm.specialties.includes(service)).length; const open = profileEditOpenCategory === category.label; return <View key={category.label} style={styles.selectionGroup}>
          <TouchableOpacity onPress={() => setProfileEditOpenCategory(open ? '' : category.label)} style={styles.categoryToggle}><Text style={styles.groupTitle}>{category.emoji || '🛠️'} {category.label} · {chosenCount} مختار {open ? '▲' : '▼'}</Text></TouchableOpacity>
          {open ? (category.services || []).map(service => <TouchableOpacity key={service} onPress={() => toggleProfileEditSpecialty(service)} style={styles.choiceRow}><Text style={styles.choiceText}>{profileEditForm.specialties.includes(service) ? '☑' : '□'} {service}</Text></TouchableOpacity>) : null}
        </View>; })}
        <AreaPicker label="مناطق العمل *" options={areas} multiple value={profileEditForm.areas} onChange={value => setProfileEditForm(current => ({ ...current, areas: value, error: '' }))} maxSelections={30} />
        <Text style={[styles.detail,{color:palette.muted}]}>تعديل بيانات الفني يُرسل للإدارة للمراجعة، وتظل بياناتك الحالية كما هي حتى الموافقة.</Text>
        {hasPendingTechEdit ? <Text style={styles.warningText}>عندك طلب تعديل بيانات بالفعل قيد مراجعة الإدارة. انتظر القرار قبل إرسال طلب جديد.</Text> : null}
      </>}
      {profileEditForm.error ? <Text style={styles.errorText}>{profileEditForm.error}</Text> : null}
      {profileEditForm.message ? <Text style={styles.successText}>{profileEditForm.message}</Text> : null}
      <Button title={profileEditForm.loading ? 'جاري الحفظ...' : isClientProfile ? 'حفظ التعديلات' : 'إرسال طلب التعديل للإدارة'} onPress={saveProfileEdits} disabled={profileEditForm.loading || hasPendingTechEdit} />
      <Button title="إلغاء" secondary onPress={() => setScreen('account')} disabled={profileEditForm.loading} />
    </ScrollView></SafeAreaView>;
}
