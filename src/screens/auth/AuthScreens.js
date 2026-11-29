import React, { useContext } from 'react';
import { View, Image, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../../theme/styles';
import { Button, Field } from '../../components/FormControls';
import Text from '../../components/AppText';
import { AppPreferencesContext } from '../../context/AppPreferencesContext';
export function LoginScreen({ authMode, username, setUsername, password, setPassword, handleLogin, loginLoading, openPasswordRecovery, setScreen }) {
  const { darkMode = false } = useContext(AppPreferencesContext);
  return <SafeAreaView style={[styles.loginSafe,darkMode&&{backgroundColor:'#10131B'}]}>
    <KeyboardAvoidingView style={[styles.loginPage,darkMode&&{backgroundColor:'#10131B'}]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}><ScrollView contentContainerStyle={styles.loginScrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <TouchableOpacity accessibilityRole="button" onPress={() => setScreen('home')} style={styles.loginBackButton}>
        <Text style={styles.loginBackText}>‹ رجوع</Text>
      </TouchableOpacity>
      <View style={styles.loginBrandBlock}>
        <View style={styles.loginLogoCircle}>
          <Image source={require('../../../assets/LOGO_UPLOAD_HERE/logo.png')} style={styles.loginLogo} resizeMode="contain" />
        </View>
        <Text style={styles.loginBrandName}>ساتڤيو</Text>
        <Text style={styles.loginBrandCaption}>خدماتك وشغلك… في مكان واحد</Text>
      </View>
      <View style={styles.loginHeading}>
        <View style={styles.loginRoleBadge}>
          <Text style={styles.loginRoleBadgeText}>{authMode === 'client' ? 'حساب عميل' : 'حساب فني'}</Text>
        </View>
        <Text style={styles.loginTitle}>{authMode === 'client' ? 'أهلًا بيك في ساتڤيو' : 'أهلًا بيك يا فني ساتڤيو'}</Text>
        <Text style={styles.loginSubtitle}>{authMode === 'client' ? 'سجّل دخولك وخلّي طلباتك أسهل.' : 'سجّل دخولك وتابع فرص الشغل المتاحة ليك.'}</Text>
      </View>
      <View style={[styles.loginFormCard,darkMode&&{backgroundColor:'#202838',borderColor:'#344155'}]}>
      <View style={styles.loginForm}>
        <Field label="رقم الهاتف" value={username} onChangeText={setUsername} placeholder="اكتب رقم الهاتف" keyboardType="phone-pad" />
        <Field label="كلمة السر" value={password} onChangeText={setPassword} secureTextEntry placeholder="اكتب كلمة السر" returnKeyType="go" onSubmitEditing={handleLogin} blurOnSubmit />
        <TouchableOpacity accessibilityRole="button" onPress={openPasswordRecovery} style={styles.recoveryLink}>
          <Text style={styles.recoveryLinkText}>نسيت كلمة السر؟ استعادة</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={handleLogin} disabled={loginLoading} style={[styles.loginGradientButton, loginLoading && styles.disabledButton]}>
          <Text style={styles.loginGradientButtonText}>{loginLoading ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}</Text>
        </TouchableOpacity>
        {authMode === 'client' && <Button title="إنشاء حساب عميل جديد" secondary onPress={() => setScreen('clientRegister')} />}
        {authMode === 'fanni' && <Button title="إنشاء حساب فني جديد" secondary onPress={() => setScreen('technicianRegister')} />}
      </View>
      <Text style={styles.loginSecurityNote}>بياناتك وحسابك في أمان</Text>
      </View>
    </ScrollView></KeyboardAvoidingView>
  </SafeAreaView>;
}

export function ChangePasswordScreen({ accountPasswordForm, setAccountPasswordForm, changeAccountPassword, setScreen, required = false }) {
  const { darkMode = false } = useContext(AppPreferencesContext);
  return <SafeAreaView style={[styles.safe,darkMode&&{backgroundColor:'#10131B'}]}><ScrollView contentContainerStyle={[styles.page,darkMode&&{backgroundColor:'#10131B'}]}>{!required ? <Button title="‹ رجوع إلى حسابي" secondary onPress={() => setScreen('account')} /> : <Text style={styles.detail}>لازم تغيّر كلمة المرور الحالية قبل ما تكمل استخدام التطبيق.</Text>}<Text style={styles.title}>تغيير كلمة المرور</Text>{!required ? <Field label="كلمة المرور الحالية" value={accountPasswordForm.currentPassword} onChangeText={v => setAccountPasswordForm(c => ({ ...c, currentPassword: v }))} secureTextEntry /> : null}<Field label="كلمة المرور الجديدة" value={accountPasswordForm.newPassword} onChangeText={v => setAccountPasswordForm(c => ({ ...c, newPassword: v }))} secureTextEntry /><Field label="تأكيد كلمة المرور الجديدة" value={accountPasswordForm.confirmPassword} onChangeText={v => setAccountPasswordForm(c => ({ ...c, confirmPassword: v }))} secureTextEntry /><Button title={accountPasswordForm.loading ? 'جاري الحفظ...' : 'حفظ كلمة المرور'} onPress={changeAccountPassword} disabled={accountPasswordForm.loading} />{accountPasswordForm.error ? <Text style={styles.errorText}>{accountPasswordForm.error}</Text> : null}</ScrollView></SafeAreaView>;
}

export function PasswordRecoveryScreen({ recoveryForm, setRecoveryForm, setScreen, startPasswordRecovery, dateLabel, sendRecoveryMessage, verifyRecoveryCode, resetRecoveredPassword, refreshPasswordRecovery }) {
  const { darkMode = false } = useContext(AppPreferencesContext);
  return <SafeAreaView style={[styles.safe,darkMode&&{backgroundColor:'#10131B'}]}><ScrollView contentContainerStyle={[styles.page,darkMode&&{backgroundColor:'#10131B'}]}><Button title="‹ رجوع لتسجيل الدخول" secondary onPress={() => setScreen('login')} /><Text style={styles.title}>استعادة كلمة المرور</Text>{!recoveryForm.token ? <><Field label="رقم الهاتف المسجل" value={recoveryForm.phone} onChangeText={v => setRecoveryForm(c => ({ ...c, phone: v }))} keyboardType="phone-pad" /><Button title={recoveryForm.loading ? 'جاري إرسال الطلب...' : 'فتح طلب دعم'} onPress={startPasswordRecovery} disabled={recoveryForm.loading} /></> : <><Text style={styles.sectionTitle}>محادثة استعادة الحساب</Text><Text style={styles.detail}>{recoveryForm.info}</Text>{recoveryForm.messages.map((m,i) => <View key={String(m._id||i)} style={styles.chatMessage}><Text style={styles.detail}>{m.senderRole === 'admin' ? 'الدعم' : 'أنت'} • {dateLabel(m.createdAt)}</Text><Text style={styles.chatMessageText}>{m.text}</Text></View>)}<Field label="رسالة للدعم" value={recoveryForm.text} onChangeText={v => setRecoveryForm(c => ({ ...c, text: v }))} returnKeyType="send" onSubmitEditing={sendRecoveryMessage} blurOnSubmit /><Button title="إرسال رسالة للدعم" onPress={sendRecoveryMessage} disabled={recoveryForm.loading} /><Field label="رمز الاستعادة الذي أرسله الدعم" value={recoveryForm.code} onChangeText={v => setRecoveryForm(c => ({ ...c, code: v }))} keyboardType="number-pad" /><Button title="التحقق من الرمز" secondary onPress={verifyRecoveryCode} disabled={recoveryForm.loading} /><Field label="كلمة المرور الجديدة" value={recoveryForm.newPassword} onChangeText={v => setRecoveryForm(c => ({ ...c, newPassword: v }))} secureTextEntry /><Field label="تأكيد كلمة المرور الجديدة" value={recoveryForm.confirmPassword} onChangeText={v => setRecoveryForm(c => ({ ...c, confirmPassword: v }))} secureTextEntry /><Button title="حفظ كلمة المرور الجديدة" onPress={resetRecoveredPassword} disabled={recoveryForm.loading} /><Button title="تحديث المحادثة" secondary onPress={refreshPasswordRecovery} /></>}{recoveryForm.error ? <Text style={styles.errorText}>{recoveryForm.error}</Text> : null}</ScrollView></SafeAreaView>;
}
