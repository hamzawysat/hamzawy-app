import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, TouchableOpacity, View } from 'react-native';
import { api, getMediaUrl } from '../../services/api';
import * as SecureStore from 'expo-secure-store';
import { COLORS } from '../../theme/colors';
import { styles } from '../../theme/styles';
import { Button, Field } from '../../components/FormControls';
import Text from '../../components/AppText';
import { AppPreferencesContext } from '../../context/AppPreferencesContext';
import { localizeText } from '../../components/AppText';
import TextInput from '../../components/AppTextInput';
import { normalizeArabicStoreSearch, matchesArabicStoreProductSearch } from '../../utils/store-search';

function requestKey(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2);
}

function StoreImage({ value, style }) {
  const [resolved, setResolved] = useState('');
  useEffect(() => {
    let active = true;
    const raw = String(value || '').trim();
    if (!raw) { setResolved(''); return () => { active = false; }; }
    if (raw.startsWith('https://') || raw.startsWith('http://')) { setResolved(raw); return () => { active = false; }; }
    const prefix = '/api/store/media/';
    let mediaId = raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
    while (mediaId.startsWith('/')) mediaId = mediaId.slice(1);
    getMediaUrl(mediaId).then(url => { if (active) setResolved(url); }).catch(() => { if (active) setResolved(''); });
    return () => { active = false; };
  }, [value]);
  return resolved ? <Image source={{ uri: resolved }} style={style} resizeMode="contain" /> : <View style={[style, { backgroundColor: '#EEF2F7', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 28 }}>📦</Text></View>;
}

export function localizedStoreText(source, field, language = 'ar', fallback = '') {
  const isEnglish = language === 'en';
  const base = source && typeof source === 'object' ? source[field] : source;
  const suffix = isEnglish ? 'En' : 'Ar';
  const snake = isEnglish ? '_en' : '_ar';
  const cap = field.charAt(0).toUpperCase() + field.slice(1);
  const localized = source && typeof source === 'object' ? (
    source.translations?.[language]?.[field] ?? source.i18n?.[language]?.[field] ??
    source[`${field}${suffix}`] ?? source[`${field}${snake}`] ??
    source[`${isEnglish ? 'english' : 'arabic'}${cap}`]
  ) : undefined;
  const value = localized ?? base ?? fallback;
  return localizeText(String(value ?? ''), language);
}

function money(value, language = 'ar') {
  const amount = Number(value || 0);
  return (Number.isFinite(amount) ? amount : 0).toLocaleString(language === 'en' ? 'en-GB' : 'ar-EG') + (language === 'en' ? ' EGP' : ' جنيه');
}

export function StoreAdBanner({ role, session, visible = true, onOpenStore }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const [item, setItem] = useState(null);
  const [displayReady, setDisplayReady] = useState(false);

  useEffect(() => {
    let active = true;
    let boundaryTimer = null;
    let retryTimer = null;
    let loading = false;
    const syncAdvertisement = async () => {
      if (!active || loading) return;
      loading = true;
      try {
        const result = await api('/store/advertisement/current?audience=' + encodeURIComponent(role));
        if (!active) return;
        setItem(result.currentAdvertisement || null);
        if (boundaryTimer) clearTimeout(boundaryTimer);
        const delay = Math.max(250, Number(result.nextChangeAt) - Number(result.serverTime) + 100);
        boundaryTimer = setTimeout(syncAdvertisement, delay);
      } catch (_) {
        if (active) retryTimer = setTimeout(syncAdvertisement, 5000);
      } finally { loading = false; }
    };
    syncAdvertisement();
    return () => {
      active = false;
      if (boundaryTimer) clearTimeout(boundaryTimer);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [role, session?.token]);

  useEffect(() => {
    if (!visible || !item || displayReady) return undefined;
    const firstDisplay = setTimeout(() => setDisplayReady(true), 9000);
    return () => clearTimeout(firstDisplay);
  }, [item?._id, visible, displayReady]);

  if (!visible || !displayReady || !item) return null;
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onOpenStore}
      style={{ marginHorizontal: 12, marginTop: 6, marginBottom: 4, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: darkMode ? '#43516B' : '#D8E1FF', backgroundColor: darkMode ? '#202838' : '#EEF2FF', flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: '#102A9B', shadowOpacity: 0.07, shadowRadius: 9, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}>
      <StoreImage value={item.imageUrl} style={{ width: 46, height: 46, borderRadius: 9 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: darkMode ? '#AFC1FF' : '#102A9B', fontSize: 10, fontWeight: '900' }}>إعلان من متجر ساتڤيو</Text>
        <Text numberOfLines={1} style={{ color: darkMode ? '#F1F5F9' : COLORS.text, fontSize: 12, fontWeight: '900', marginTop: 2 }}>{localizedStoreText(item, 'name', language, 'منتج مميز')}</Text>
        <Text style={{ color: '#102A9B', fontSize: 12, fontWeight: '900', marginTop: 3 }}>{money(item.price, language)}</Text>
      </View>
      <Text style={{ color: darkMode ? '#AFC1FF' : '#102A9B', fontWeight: '900' }}>شاهد ←</Text>
    </TouchableOpacity>
  );
}

export default function StoreScreen({ role, session, walletBalance, onWalletBalanceChange, darkMode = false, language = 'ar' }) {
  const dark = Boolean(darkMode);
  const isEnglish = language === 'en';
  const tr = (ar, en) => isEnglish ? en : ar;
  const moneyLabel = value => money(value, language);
  const showAlert = (title, message, buttons, options) => Alert.alert(localizeText(title, language), localizeText(message, language), Array.isArray(buttons) ? buttons.map(item => ({ ...item, text: localizeText(item.text, language) })) : buttons, options);
  const walletPaymentPrompt = error => {
    const data = error?.data || {};
    const required = Number(data.required);
    const balance = Number(data.balance);
    if (Number.isFinite(required) && Number.isFinite(balance) && required > balance) {
      return (error.message || 'رصيد المحفظة غير كافٍ لهذا الطلب.') + '\nقيمة الطلب: ' + moneyLabel(required) + '\nرصيدك الحالي: ' + moneyLabel(balance) + '\nالمبلغ المطلوب شحنه: ' + moneyLabel(required - balance) + '\nيمكنك شحن المحفظة أو اختيار الدفع عند الاستلام لإكمال الشراء.';
    }
    if (String(error.message || '').includes('مجمدة')) return error.message + '\nمحفظتك مجمدة حاليًا؛ اختر الدفع عند الاستلام أو تواصل مع الدعم لإعادة تفعيلها.';
    return (error.message || 'رصيد المحفظة غير كافٍ.') + '\nيمكنك اختيار الدفع عند الاستلام أو شحن المحفظة ثم إعادة المحاولة.';
  };
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [submitting, setSubmitting] = useState(false);
  const [previousOrdersOpen, setPreviousOrdersOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [expandedProductDetails, setExpandedProductDetails] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [cartNote, setCartNote] = useState('');
  const [cartPaymentMethod, setCartPaymentMethod] = useState('wallet');
  const [cartSubmitting, setCartSubmitting] = useState(false);
  const [cartLoadedFor, setCartLoadedFor] = useState('');
  const cartStorageKey = useMemo(() => 'sonaa.store.cart.v1:' + role + ':' + String(session?.user?._id || session?.user?.id || 'account'), [role, session?.user?._id, session?.user?.id]);

  useEffect(() => {
    let active = true;
    setCart([]);
    setCartLoadedFor('');
    SecureStore.getItemAsync(cartStorageKey).then(serialized => {
      if (!active) return;
      let saved = [];
      try {
        const parsed = JSON.parse(serialized || '[]');
        if (Array.isArray(parsed)) saved = parsed.filter(item => item && typeof item.productId === 'string' && Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0);
      } catch (_) {}
      setCart(saved);
      setCartLoadedFor(cartStorageKey);
    }).catch(() => { if (active) setCartLoadedFor(cartStorageKey); });
    return () => { active = false; };
  }, [cartStorageKey]);

  useEffect(() => {
    if (cartLoadedFor !== cartStorageKey) return;
    SecureStore.setItemAsync(cartStorageKey, JSON.stringify(cart)).catch(() => {});
  }, [cart, cartLoadedFor, cartStorageKey]);

  const load = useCallback(async (silent = false) => {
    if (!session?.token) return;
    if (silent) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled([
        api('/store/products'),
        api('/store/' + role + '/orders', { token: session.token })
      ]);
      if (results[0].status === 'rejected') throw results[0].reason;
      const catalog = results[0].value;
      setProducts((Array.isArray(catalog.products) ? catalog.products : []).filter(item => role !== 'client' || item?.type !== 'subscription'));
      setCategories(Array.isArray(catalog.categories) ? catalog.categories : []);
      setOrders((results[1].status === 'fulfilled' && Array.isArray(results[1].value.orders) ? results[1].value.orders : []).filter(order => role !== 'client' || (order?.productType !== 'subscription' && !(Array.isArray(order?.items) && order.items.some(item => item?.productType === 'subscription')))));
    } catch (e) {
      setError(e.message || 'تعذر تحميل المتجر حاليًا.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [role, session?.token]);

  useEffect(() => { load(); }, [load]);

  const openPurchase = item => {
    setSelected(item);
    setQuantity('1');
    setNote('');
    setPaymentMethod('wallet');
  };

  const submitPurchase = async () => {
    if (!selected || submitting) return;
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 1000) {
      showAlert('الكمية غير صحيحة', 'اكتب كمية من 1 إلى 99.');
      return;
    }
    const isSubscription = selected.type === 'subscription';
    const key = requestKey('store');
    const send = method => api('/store/' + role + '/orders', {
      method: 'POST',
      token: session.token,
      body: {
        productId: String(selected._id),
        quantity: qty,
        ...(!isSubscription ? { expectedPrice: Number(selected.price || 0) } : {}),
        note: String(note || '').trim().slice(0, 500),
        ...(isSubscription ? {} : { paymentMethod: method }),
        idempotencyKey: key
      }
    });
    setSubmitting(true);
    try {
      let result;
      try {
        result = await send(isSubscription ? undefined : paymentMethod);
      } catch (e) {
        if (!isSubscription && paymentMethod === 'wallet' && e.status === 409 && e.canUseCashOnDelivery === true) {
          setSubmitting(false);
          showAlert('الرصيد غير كافٍ', walletPaymentPrompt(e) + '\nهل تريد إكمال الطلب والدفع عند الاستلام؟', [
            { text: 'إلغاء', style: 'cancel' },
            { text: 'الدفع عند الاستلام', onPress: async () => {
              setSubmitting(true);
              try {
                const fallback = await send('cash_on_delivery');
                if (fallback.balance !== undefined) onWalletBalanceChange?.(Number(fallback.balance));
                setSelected(null);
                showAlert('تم إرسال الطلب', fallback.message || 'تم إرسال طلب الشراء.');
                await load(true);
              } catch (fallbackError) {
                showAlert('تعذر إرسال الطلب', fallbackError.message || 'حاول مرة أخرى.');
              } finally { setSubmitting(false); }
            } }
          ]);
          return;
        }
        throw e;
      }
      if (result.balance !== undefined) onWalletBalanceChange?.(Number(result.balance));
      setSelected(null);
      showAlert('تم إرسال الطلب', result.message || 'تم إرسال طلب الشراء بنجاح.');
      await load(true);
    } catch (e) {
      if (e?.data?.priceChanged === true) {
        try {
          const catalog = await api('/store/products');
          const freshProducts = Array.isArray(catalog.products) ? catalog.products : [];
          setProducts(freshProducts.filter(item => role !== 'client' || item?.type !== 'subscription'));
          setCategories(Array.isArray(catalog.categories) ? catalog.categories : []);
          const freshSelected = freshProducts.find(item => String(item._id) === String(selected?._id));
          if (freshSelected) setSelected(freshSelected);
        } catch (_) {}
        showAlert('السعر اتغير', 'تم تحديث سعر المنتج. راجع سعر القطعة وإجمالي الكمية قبل تأكيد الشراء مرة أخرى. لم يتم إرسال الطلب ولم يتم خصم أي مبلغ.');
        return;
      }
      showAlert('تعذر إرسال الطلب', e.message || 'حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const addToCart = item => {
    if (!item?._id) return;
    if (item.type === 'subscription') { openPurchase(item); return; }
    const productId = String(item._id);
    setCart(current => {
      const existing = current.find(entry => entry.productId === productId);
      if (existing) return current.map(entry => entry.productId === productId
        ? { ...entry, quantity: Math.min(1000, Number(entry.quantity || 1) + 1) }
        : entry);
      return [...current, { productId, name: String(item.name || 'منتج'), price: Number(item.price || 0), quantity: 1 }];
    });
    showAlert('سلة المشتريات', 'تمت إضافة المنتج إلى السلة.');
  };

  const updateCartQuantity = (productId, quantity) => {
    const next = Number(quantity);
    if (!Number.isInteger(next) || next < 0 || next > 1000) return;
    setCart(current => next === 0
      ? current.filter(item => item.productId !== String(productId))
      : current.map(item => item.productId === String(productId) ? { ...item, quantity: next } : item));
  };

  const refreshCartPrices = async () => {
    const catalog = await api('/store/products');
    const freshProducts = Array.isArray(catalog.products) ? catalog.products : [];
    setProducts(freshProducts);
    setCategories(Array.isArray(catalog.categories) ? catalog.categories : []);
    setCart(current => current.map(entry => {
      const fresh = freshProducts.find(product => String(product._id) === entry.productId);
      return fresh ? { ...entry, name: String(fresh.name || entry.name), price: Number(fresh.price || 0) } : entry;
    }));
  };

  const submitCartOrder = async () => {
    if (!cart.length || cartSubmitting) return;
    if (cart.length > 50) {
      showAlert('السلة كبيرة', 'الحد الأقصى للطلب المجمع هو 50 منتجًا مختلفًا.');
      return;
    }
    const key = requestKey('store-bulk');
    const send = method => api('/store/' + role + '/orders/bulk', {
      method: 'POST',
      token: session.token,
      body: {
        items: cart.map(item => ({
          productId: item.productId,
          quantity: Number(item.quantity || 1),
          expectedPrice: Number(item.price || 0)
        })),
        note: String(cartNote || '').trim().slice(0, 1000),
        paymentMethod: method,
        idempotencyKey: key
      }
    });
    setCartSubmitting(true);
    try {
      let result;
      try {
        result = await send(cartPaymentMethod);
      } catch (error) {
        if (error?.priceChanged) {
          try { await refreshCartPrices(); } catch (_) {}
          showAlert('السعر اتغير', 'حدّثنا أسعار المنتجات المتاحة في السلة. راجع سعر كل منتج وإجمالي القطع وإجمالي السلة، ثم اضغط تأكيد الطلب مرة أخرى. لم يتم إرسال الطلب ولم يتم خصم أي مبلغ.');
          return;
        }
        if (cartPaymentMethod === 'wallet' && error?.status === 409 && error?.canUseCashOnDelivery === true) {
          setCartSubmitting(false);
          showAlert('رصيد المحفظة غير كافٍ', walletPaymentPrompt(error) + '\nهل تريد إكمال الطلب والدفع عند الاستلام؟', [
            { text: 'إلغاء', style: 'cancel' },
            { text: 'الدفع عند الاستلام', onPress: async () => {
              setCartSubmitting(true);
              try {
                const fallback = await send('cash_on_delivery');
                if (fallback.balance !== undefined) onWalletBalanceChange?.(Number(fallback.balance));
                setCart([]);
                setCartNote('');
                showAlert('تم إرسال الطلب', fallback.message || 'تم إرسال طلب الشراء المجمع.');
                await load(true);
              } catch (fallbackError) {
                if (fallbackError?.priceChanged) {
                  try { await refreshCartPrices(); } catch (_) {}
                  showAlert('السعر اتغير', 'تم تحديث أسعار المنتجات المتاحة. راجع سعر كل منتج وإجمالي القطع وإجمالي السلة، ثم أعد تأكيد الطلب. لم يتم إرسال الطلب ولم يتم خصم أي مبلغ.');
                } else {
                  showAlert('تعذر إرسال الطلب', fallbackError.message || 'حاول مرة أخرى.');
                }
              } finally { setCartSubmitting(false); }
            } }
          ]);
          return;
        }
        throw error;
      }
      if (result.balance !== undefined) onWalletBalanceChange?.(Number(result.balance));
      setCart([]);
      setCartNote('');
      showAlert('تم إرسال الطلب', result.message || 'تم إرسال طلب الشراء المجمع بنجاح.');
      await load(true);
    } catch (error) {
      showAlert('تعذر إرسال الطلب', error.message || 'حاول مرة أخرى.');
    } finally {
      setCartSubmitting(false);
    }
  };

  const userBalance = Number(walletBalance ?? session?.user?.walletBalance ?? session?.user?.balance ?? 0);
  const groupedProducts = useMemo(() => {
    const groups = new Map();
    (Array.isArray(products) ? products : []).forEach((item, index) => {
      const category = String(item?.category || 'عام').trim() || 'عام';
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push({ item, index });
    });
    return Array.from(groups.entries()).map(([category, items]) => {
      const categoryInfo = (Array.isArray(categories) ? categories : []).find(entry => String(entry?.name || '') === category);
      const fallbackProduct = items.find(({ item }) => String(item?.imageUrl || '').trim())?.item || items[0]?.item;
      return { category, label: localizedStoreText(categoryInfo || { name: category }, 'name', language, category), items, imageUrl: String(categoryInfo?.imageUrl || fallbackProduct?.imageUrl || '').trim() };
    });
  }, [products, categories, language]);
  const selectedGroup = groupedProducts.find(group => group.category === selectedCategory);
  const normalizedQuery = normalizeArabicStoreSearch(searchQuery);
  const searchMatches = useMemo(() => products
    .map((item, index) => ({ item, index }))
     .filter(({ item }) => matchesArabicStoreProductSearch({ ...item, name: localizedStoreText(item, 'name', language), category: localizedStoreText(item, 'category', language), description: localizedStoreText(item, 'description', language), details: localizedStoreText(item, 'details', language), offerText: localizedStoreText(item, 'offerText', language) }, normalizedQuery)), [products, normalizedQuery, language]);
  const displayedProducts = normalizedQuery ? searchMatches : (selectedGroup?.items || null);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0), [cart]);
  const cartTotalQuantity = useMemo(() => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0), [cart]);

  return (
    <View style={{ width: '100%', backgroundColor: dark ? '#10131B' : undefined }}>
      <View style={{ padding: 14, paddingBottom: 28, backgroundColor: dark ? '#10131B' : undefined }}>
        <View style={{ backgroundColor: dark ? '#202D48' : '#101F9B', borderRadius: 21, padding: 17, marginBottom: 13, shadowColor: '#07136E', shadowOpacity: 0.15, shadowRadius: 12, elevation: 4 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900', textAlign: 'right' }}>{tr('متجر ساتڤيو','SATVIEW Store')}</Text>
          <Text style={{ color: '#E2E8FF', fontSize: 12, fontWeight: '700', textAlign: 'right', marginTop: 5 }}>{tr('منتجات وخدمات مختارة… اطلب بسهولة وتابع مشترياتك','Selected products and services. Order easily and track your purchases.')}</Text>
          <View style={{ alignSelf: 'flex-end', marginTop: 11, backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ color: '#101F9B', fontSize: 11, fontWeight: '900' }}>{tr('تسوق الآن','Shop now')}</Text>
          </View>
        </View>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={tr('ابحث عن منتج أو قسم أو وصف...','Search products, categories, or descriptions...')}
          placeholderTextColor={COLORS.muted}
          accessibilityLabel="البحث في منتجات المتجر"
          style={{ backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 15, paddingHorizontal: 14, paddingVertical: 13, color: COLORS.text, textAlign: 'right', marginBottom: 12, borderColor: '#DDE3F3' }}
        />
        <View style={[styles.dataCard, { marginBottom: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: previousOrdersOpen }}
              onPress={() => setPreviousOrdersOpen(open => !open)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
            >
              <Text style={[styles.cardTitleSmall, dark && { color: '#E8EEF8' }]}>طلبات المتجر السابقة ({orders.length})</Text>
              <Text style={{ color: COLORS.navy, fontSize: 18, fontWeight: '900' }}>{previousOrdersOpen ? '⌃' : '⌄'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => load(true)} disabled={loading || refreshing}>
              <Text style={{ color: COLORS.navy, fontWeight: '900' }}>{refreshing ? '...' : 'تحديث'}</Text>
            </TouchableOpacity>
          </View>
          {previousOrdersOpen ? (
            orders.length ? orders.map((order, index) => (
              <View key={String(order._id || index)} style={{ paddingVertical: 9, borderTopWidth: index ? 1 : 0, borderTopColor: COLORS.border }}>
                <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>{localizedStoreText(order, 'productName', language, order.name || 'طلب متجر')}</Text>
                <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>عدد القطع: {order.quantity || 1} • إجمالي الطلب: {moneyLabel(order.total)} • الحالة: {order.status || 'قيد المراجعة'}</Text>
                {order.createdAt ? <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>{new Date(order.createdAt).toLocaleString('ar-EG')}</Text> : null}
              </View>
            )) : <Text style={[styles.emptyText, dark && { color: '#E8EEF8' }]}>{tr('لسه مفيش طلبات شراء.','No purchase orders yet.')}</Text>
          ) : null}
        </View>
        {cart.length ? (
          <View style={[styles.dataCard, { marginBottom: 12 }]}>
            <Text style={[styles.cardTitleSmall, dark && { color: '#E8EEF8' }]}>سلة المشتريات</Text>
            <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>عدد المنتجات المختلفة: {cart.length} • إجمالي القطع المطلوبة: {cartTotalQuantity}</Text>
            {cart.map(item => (
              <View key={item.productId} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.border }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>{localizedStoreText(products.find(product => String(product._id) === item.productId) || item, 'name', language, item.name)}</Text>
                  <Text style={[styles.detailSmall, dark && { color: '#E8EEF8' }]}>سعر القطعة: {moneyLabel(item.price)} • الكمية: {item.quantity} • إجمالي المنتج: {moneyLabel(Number(item.price || 0) * Number(item.quantity || 1))}</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={'تقليل كمية ' + item.name} onPress={() => updateCartQuantity(item.productId, Number(item.quantity) - 1)} style={{ padding: 8 }}>
                  <Text style={{ color: COLORS.navy, fontSize: 18, fontWeight: '900' }}>−</Text>
                </TouchableOpacity>
                <Text style={{ color: COLORS.text, fontWeight: '900' }}>{item.quantity}</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={'زيادة كمية ' + item.name} onPress={() => updateCartQuantity(item.productId, Math.min(1000, Number(item.quantity) + 1))} style={{ padding: 8 }}>
                  <Text style={{ color: COLORS.navy, fontSize: 18, fontWeight: '900' }}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={'حذف ' + item.name} onPress={() => updateCartQuantity(item.productId, 0)} style={{ padding: 6 }}>
                  <Text style={{ color: COLORS.red, fontSize: 11, fontWeight: '900' }}>{tr('حذف','Delete')}</Text>
                </TouchableOpacity>
              </View>
            ))}
            <Text style={[styles.detailBold, { textAlign: 'right', marginTop: 12 }]}>إجمالي السلة: {moneyLabel(cartTotal)}</Text>
            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>{tr('طريقة الدفع','Payment method')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={() => setCartPaymentMethod('wallet')} style={{ flex: 1, padding: 11, borderRadius: 10, borderWidth: 1, borderColor: cartPaymentMethod === 'wallet' ? COLORS.navy : COLORS.border, backgroundColor: cartPaymentMethod === 'wallet' ? '#EEF2FF' : COLORS.white }}>
                <Text style={{ textAlign: 'center', fontWeight: '900', color: COLORS.text }}>{tr('من المحفظة','From wallet')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCartPaymentMethod('cash_on_delivery')} style={{ flex: 1, padding: 11, borderRadius: 10, borderWidth: 1, borderColor: cartPaymentMethod === 'cash_on_delivery' ? COLORS.navy : COLORS.border, backgroundColor: cartPaymentMethod === 'cash_on_delivery' ? '#EEF2FF' : COLORS.white }}>
                <Text style={{ textAlign: 'center', fontWeight: '900', color: COLORS.text }}>{tr('عند الاستلام','Cash on delivery')}</Text>
              </TouchableOpacity>
            </View>
            <Field label={tr('ملاحظات للطلب (اختياري)','Order notes (optional)')} value={cartNote} onChangeText={setCartNote} multiline />
            <Button title={cartSubmitting ? 'جاري إرسال الطلب...' : 'تأكيد الطلب المجمع'} onPress={submitCartOrder} disabled={cartSubmitting} />
          </View>
        ) : null}
        {loading ? <ActivityIndicator color={COLORS.navy} size="large" /> : error ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}><Text style={styles.errorText}>{error}</Text><Button title={tr('إعادة المحاولة','Retry')} onPress={() => load()} /></View> :
          displayedProducts ? (
            <View style={{ marginBottom: 12 }}>
              {normalizedQuery ? (
                <Text style={[styles.sectionTitle, { textAlign: 'right', marginBottom: 12 }]}>نتائج البحث: {displayedProducts.length} منتج</Text>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <TouchableOpacity accessibilityRole="button" onPress={() => setSelectedCategory('')}
                    style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.white }}>
                    <Text style={{ color: COLORS.navy, fontSize: 12, fontWeight: '900' }}>{tr('← كل الأقسام','← All categories')}</Text>
                  </TouchableOpacity>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.sectionTitle, dark && { color: '#E8EEF8' }]}>{selectedGroup?.label || selectedGroup?.category}</Text>
                    <Text style={{ color: COLORS.muted, fontSize: 11, fontWeight: '700' }}>{displayedProducts.length} منتج</Text>
                  </View>
                </View>
              )}
              {normalizedQuery && !displayedProducts.length ? <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}><Text style={[styles.emptyText, dark && { color: '#E8EEF8' }]}>{tr('ملقيناش منتجات مطابقة. جرّب كلمة أقصر أو كتابة مختلفة.','No matching products found. Try a shorter or different search.')}</Text></View> : null}
              {displayedProducts.map(({ item, index }) => (
                <View key={String(item._id || index)} style={[styles.dataCard, { marginBottom: 10, flexDirection: 'column', alignItems: 'stretch', gap: 10, overflow: 'hidden' }]}>
                  <StoreImage value={item.imageUrl} style={{ width: '100%', height: 180, borderRadius: 12, alignSelf: 'stretch' }} />
                  <View style={{ width: '100%', minWidth: 0 }}>
                    <Text style={[styles.cardTitleSmall, { textAlign: 'right' }]}>{localizedStoreText(item, 'name', language, 'منتج')}</Text>
                    <Text style={[styles.detail, { fontWeight: '900', color: COLORS.navy, marginTop: 6, textAlign: 'right' }]}>{moneyLabel(item.price)}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityState={{ expanded: Boolean(expandedProductDetails[String(item._id || index)]) }}
                      onPress={() => setExpandedProductDetails(current => ({ ...current, [String(item._id || index)]: !current[String(item._id || index)] }))}
                      style={{ alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 2, marginTop: 4 }}
                    >
                      <Text style={{ color: COLORS.navy, fontSize: 12, fontWeight: '900' }}>
                        {tr('تفاصيل المنتج','Product details')} {expandedProductDetails[String(item._id || index)] ? '⌃' : '⌄'}
                      </Text>
                    </TouchableOpacity>
                    {expandedProductDetails[String(item._id || index)] ? (
                      <View style={{ marginTop: 4, padding: 10, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: COLORS.border, gap: 6, width: '100%' }}>
                        <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{tr('النوع: ','Type: ')}{item.type === 'subscription' ? tr('اشتراك / تجديد اشتراك','Subscription / renewal') : tr('منتج وبضاعة','Product')}{item.subscriptionDuration ? ' • ' + localizedStoreText(item, 'subscriptionDuration', language) : ''}</Text>
                        <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{tr('الوصف: ','Description: ')}{localizedStoreText(item, 'description', language, 'لا يوجد وصف')}</Text>
                        {String(item.details || '').trim() ? <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{tr('المواصفات: ','Specifications: ')}{localizedStoreText(item, 'details', language)}</Text> : null}
                        {item.originalPrice != null && Number(item.originalPrice) > Number(item.price) ? <Text style={[styles.detail, { textDecorationLine: 'line-through' }]}>{tr('السعر السابق: ','Previous price: ')}{moneyLabel(item.originalPrice)}</Text> : null}
                        {item.offerText ? <Text style={[styles.detail, { color: COLORS.greenDark }]}>{localizedStoreText(item, 'offerText', language)}</Text> : null}
                      </View>
                    ) : null}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 8, marginTop: 8, width: '100%' }}>
                      <TouchableOpacity accessibilityRole="button" onPress={() => addToCart(item)}
                        style={{ flexGrow: 1, flexBasis: 0, minWidth: 112, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.navy, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 11 }}>
                        <Text style={{ color: COLORS.white, fontWeight: '900', fontSize: 12, textAlign: 'center' }}>{item.type === 'subscription' ? 'اطلب الاشتراك' : 'أضف للسلة'}</Text>
                      </TouchableOpacity>
                      {item.type !== 'subscription' ? <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => openPurchase(item)}
                        style={{ flexGrow: 1, flexBasis: 0, minWidth: 112, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.blue, borderColor: COLORS.indigo700, borderWidth: 1, borderBottomWidth: 3, borderBottomColor: COLORS.indigo700, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, minHeight: 42 }}
                      >
                        <Text style={{ color: COLORS.white, fontWeight: '800', fontSize: 12, textAlign: 'center' }}>{tr('شراء مباشر','Buy now')}</Text>
                      </TouchableOpacity> : null}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          ) : groupedProducts.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
              {groupedProducts.map(group => {
                const coverProduct = group.items.find(({ item }) => String(item?.imageUrl || '').trim())?.item || group.items[0]?.item;
                return (
                  <TouchableOpacity key={group.category} accessibilityRole="button"
                    accessibilityLabel={'فتح قسم ' + group.category}
                    onPress={() => setSelectedCategory(group.category)}
                    style={{ width: '48%', marginBottom: 2, borderRadius: 19, borderWidth: 1, borderColor: '#E5E9F2', backgroundColor: COLORS.white, overflow: 'hidden' }}>
                    <StoreImage value={group.imageUrl || coverProduct?.imageUrl} style={{ width: '100%', height: 112 }} />
                    <View style={{ padding: 12 }}>
                      <Text numberOfLines={1} style={{ color: COLORS.navy, fontSize: 13, fontWeight: '900', textAlign: 'right' }}>{group.label}</Text>
                      <Text style={{ color: COLORS.muted, fontSize: 10, fontWeight: '700', textAlign: 'right', marginTop: 4 }}>{group.items.length} منتج</Text>
                      <Text style={{ color: COLORS.navy, fontSize: 10, fontWeight: '900', textAlign: 'right', marginTop: 8 }}>{tr('عرض المنتجات ←','Browse products ←')}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : <View style={[styles.dataCard, dark && { backgroundColor: '#202838', borderColor: '#344155' }]}><Text style={[styles.emptyText, dark && { color: '#E8EEF8' }]}>{tr('لا توجد منتجات متاحة حاليًا.','No products are currently available.')}</Text></View>}
      </View>
      <Modal transparent visible={Boolean(selected)} animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: dark ? '#202838' : COLORS.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 10 }}>
            <Text style={[styles.cardTitlePremium, dark && { color: '#E8EEF8' }]}>{selected ? localizedStoreText(selected, 'name', language, 'طلب المنتج') : tr('طلب المنتج','Product request')}</Text>
            <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>سعر القطعة: {moneyLabel(selected?.price)}</Text>
            <Field label={tr('عدد القطع المطلوبة','Quantity')} value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
            <Text style={[styles.detailBold, dark && { color: '#E8EEF8' }]}>إجمالي المنتج: {moneyLabel(Number(selected?.price || 0) * Math.max(0, Number(quantity) || 0))}</Text>
            <Field label="ملاحظات للطلب (اختياري)" value={note} onChangeText={setNote} multiline />
            {selected?.type !== 'subscription' ? <>
              <Text style={[styles.sectionTitle, dark && { color: '#E8EEF8' }]}>{tr('طريقة الدفع','Payment method')}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => setPaymentMethod('wallet')} style={{ flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: paymentMethod === 'wallet' ? COLORS.navy : COLORS.border, backgroundColor: paymentMethod === 'wallet' ? '#EEF2FF' : COLORS.white }}><Text style={{ textAlign: 'center', fontWeight: '900', color: COLORS.text }}>{tr('من المحفظة','From wallet')}</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setPaymentMethod('cash_on_delivery')} style={{ flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: paymentMethod === 'cash_on_delivery' ? COLORS.navy : COLORS.border, backgroundColor: paymentMethod === 'cash_on_delivery' ? '#EEF2FF' : COLORS.white }}><Text style={{ textAlign: 'center', fontWeight: '900', color: COLORS.text }}>{tr('عند الاستلام','Cash on delivery')}</Text></TouchableOpacity>
              </View>
            </> : <Text style={[styles.detail, dark && { color: '#E8EEF8' }]}>{tr('طلب الاشتراك لا يخصم أي مبلغ الآن؛ يتم تأكيده وفق إجراءات المتجر.','Subscription requests are not charged now; they are confirmed through the store process.')}</Text>}
            <Button title={submitting ? 'جاري إرسال الطلب...' : 'تأكيد طلب الشراء'} onPress={submitPurchase} disabled={submitting} />
            <Button title={tr('إلغاء','Cancel')} secondary onPress={() => setSelected(null)} disabled={submitting} />
          </View>
        </View>
      </Modal>
    </View>
  );
}