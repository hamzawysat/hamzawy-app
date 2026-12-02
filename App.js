import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, AppState, Easing, Linking, View, Text, Image } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import AppScreens from './src/screens/AppScreens';
import StartupErrorBoundary from './src/components/StartupErrorBoundary';
import { styles } from './src/theme/styles';
import { splashStyles } from './src/theme/splashStyles';

const APP_UPDATE_MANIFEST_URL = 'https://hamzawysat.github.io/hamzawy-download/app-update.json';

function compareVersions(left, right) {
  const a = String(left || '').split('.').map(part => Number.parseInt(part, 10) || 0);
  const b = String(right || '').split('.').map(part => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] || 0) - (b[index] || 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [appLanguage, setAppLanguage] = useState('ar');
  const [headerInitial, setHeaderInitial] = useState('');
  const handleScreenChange = useCallback((screen, initial) => {
    setCurrentScreen(screen);
    if (initial !== undefined) setHeaderInitial(initial);
  }, []);
  const [authRestoring, setAuthRestoring] = useState(true);
  const [splashMinimumElapsed, setSplashMinimumElapsed] = useState(false);
  const [updateStatus, setUpdateStatus] = useState('');
  const updateInProgress = useRef(false);
  const updateDownloaded = useRef(false);
  const applyingUpdate = useRef(false);
  const releaseUpdatePromptShown = useRef(false);
  const appState = useRef(AppState.currentState);
  const spin = useRef(new Animated.Value(0)).current;
  const showSplash = authRestoring || !splashMinimumElapsed;
  const showBrandHeader = !['home', 'login'].includes(currentScreen);

  const applyDownloadedUpdate = useCallback(async () => {
    if (!updateDownloaded.current || applyingUpdate.current || appState.current !== 'active') return;
    applyingUpdate.current = true;
    try {
      await Updates.reloadAsync();
    } catch (error) {
      applyingUpdate.current = false;
      console.warn('تعذر تطبيق تحديث التطبيق:', error?.message || error);
    }
  }, [authRestoring, currentScreen]);

  const checkAndDownloadUpdate = useCallback(async () => {
    if (!Updates.isEnabled || updateInProgress.current || updateDownloaded.current) return;
    updateInProgress.current = true;
    try {
      const update = await Updates.checkForUpdateAsync();
      if (!update.isAvailable) return;
      setUpdateStatus('جاري تحديث التطبيق...');
      const result = await Updates.fetchUpdateAsync();
      if (result.isNew) {
        updateDownloaded.current = true;
        setUpdateStatus('جاري تحديث التطبيق...');
        await applyDownloadedUpdate();
      } else {
        setUpdateStatus('');
      }
    } catch (error) {
      setUpdateStatus('');
      console.warn('تعذر فحص أو تنزيل تحديث التطبيق:', error?.message || error);
    } finally {
      updateInProgress.current = false;
    }
  }, [applyDownloadedUpdate]);

  useEffect(() => {
    let cancelled = false;
    const checkForPublishedApk = async () => {
      if (releaseUpdatePromptShown.current) return;
      try {
        const response = await fetch(APP_UPDATE_MANIFEST_URL, {
          headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
        });
        if (!response.ok) return;
        const manifest = await response.json();
        const installedVersion = Constants.expoConfig?.version || Constants.manifest?.version;
        const latestVersion = String(manifest?.latestVersion || '').trim();
        const downloadUrl = String(manifest?.downloadPageUrl || '').trim();
        if (cancelled || !installedVersion || !/^\d+(?:\.\d+){1,3}$/.test(latestVersion) || !downloadUrl.startsWith('https://')) return;
        if (compareVersions(latestVersion, installedVersion) <= 0) return;
        releaseUpdatePromptShown.current = true;
        const message = String(manifest?.message || 'يتوفر تحديث جديد من تطبيق SATVIEW. حدّث التطبيق للحصول على أحدث المميزات والإصلاحات.');
        Alert.alert('يتوفر تحديث جديد', message, [
          {
            text: 'ذكرني لاحقًا',
            style: 'cancel',
            onPress: () => { releaseUpdatePromptShown.current = true; }
          },
          {
            text: 'تحديث الآن',
            onPress: () => {
              releaseUpdatePromptShown.current = true;
              Linking.openURL(downloadUrl).catch(error => {
                console.warn('تعذر فتح صفحة تحميل التحديث:', error?.message || error);
              });
            }
          }
        ], { cancelable: true, onDismiss: () => { releaseUpdatePromptShown.current = true; } });
      } catch (error) {
        console.warn('تعذر فحص إصدار تطبيق SATVIEW:', error?.message || error);
      }
    };
    void checkForPublishedApk();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      const previousState = appState.current;
      appState.current = nextState;
      if (nextState === 'active' && previousState !== 'active') {
        if (updateDownloaded.current) void applyDownloadedUpdate();
        else void checkAndDownloadUpdate();
      }
    });

    // Check for OTA updates periodically while the app remains in the foreground.
    // A downloaded update is applied only when the app is safely on the home screen.
    const updateCheckInterval = setInterval(() => {
      if (appState.current === 'active' && !updateDownloaded.current) {
        void checkAndDownloadUpdate();
      }
    }, 60 * 1000);

    void checkAndDownloadUpdate();
    return () => {
      subscription.remove();
      clearInterval(updateCheckInterval);
    };
  }, [applyDownloadedUpdate, checkAndDownloadUpdate]);

  useEffect(() => {
    void applyDownloadedUpdate();
  }, [applyDownloadedUpdate]);

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(spin, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(spin, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    animation.start();
    const timer = setTimeout(() => setSplashMinimumElapsed(true), 2200);
    return () => { animation.stop(); clearTimeout(timer); };
  }, [spin]);

  const logoRotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '18deg'] });
  return <StartupErrorBoundary language={appLanguage}><View style={styles.appRoot}>
    {showBrandHeader ? <SafeAreaView style={styles.brandHeaderSafe}>
      <View style={styles.brandHeader}>
        {headerInitial ? <View style={styles.brandHeaderAvatar}><Text style={styles.brandHeaderAvatarStar}>✦</Text><Text style={styles.brandHeaderAvatarText}>{headerInitial}</Text></View> : null}
        <Image source={require("./assets/LOGO_UPLOAD_HERE/logo.png")} style={styles.brandHeaderLogo} resizeMode="contain" />
        <Text style={styles.brandHeaderTitle}>SATVIEW</Text>
      </View>
    </SafeAreaView> : null}
    <View style={styles.appScreenArea}><AppScreens onScreenChange={handleScreenChange} onAuthRestoringChange={setAuthRestoring} onAppLanguageChange={setAppLanguage} /></View>
    {showSplash ? <View style={splashStyles.overlay}>
      <View style={splashStyles.logoFrame}>
        <Animated.Image source={require("./assets/LOGO_UPLOAD_HERE/logo.png")} style={[splashStyles.logo, { transform: [{ rotate: logoRotation }] }]} resizeMode="contain" />
      </View>
      <Text style={splashStyles.title}>SATVIEW</Text>
      <Text style={splashStyles.caption}>{appLanguage === 'en' ? 'Satellite dishes • CCTV cameras • Screens' : 'الدش • كاميرات المراقبة • الشاشات'}</Text>
      {updateStatus ? <Text style={{ color: '#FFFFFF', marginTop: 8, fontSize: 13, fontWeight: '900' }}>{appLanguage === 'en' ? 'Updating app...' : updateStatus}</Text> : null}
      <View style={splashStyles.loadingTrack}><View style={splashStyles.loadingFill} /></View>
    </View> : null}
    {updateStatus && !showSplash ? <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 22, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#102A9B', elevation: 8 }}>
      <Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 13, fontWeight: '900' }}>{appLanguage === 'en' ? 'Updating app...' : updateStatus}</Text>
    </View> : null}
  </View></StartupErrorBoundary>;
}
export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}
