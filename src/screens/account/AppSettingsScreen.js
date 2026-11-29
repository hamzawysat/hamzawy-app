import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../../theme/styles';
export default function AppSettingsScreen({ setScreen, darkMode, setDarkMode, language, setLanguage }) {
 const tr=(ar,en)=>language==='en'?en:ar;
 return <SafeAreaView style={[styles.safe,{backgroundColor:darkMode?'#10131B':'#F4F8FC'}]}><ScrollView contentContainerStyle={[styles.page,{backgroundColor:darkMode?'#10131B':'#F4F8FC'}]}>
 <TouchableOpacity onPress={()=>setScreen('account')} style={{padding:12,backgroundColor:darkMode?'#242938':'#FFFFFF',borderRadius:12}}><Text style={{color:darkMode?'#FFFFFF':'#101F9B',fontWeight:'800',textAlign:'right'}}>‹ {tr('رجوع إلى حسابي','Back to account')}</Text></TouchableOpacity>
 <Text style={{fontSize:22,fontWeight:'900',textAlign:'right',color:darkMode?'#FFFFFF':'#101F9B',marginVertical:12}}>{tr('إعدادات التطبيق','App settings')}</Text>
 <View style={{padding:16,borderRadius:16,backgroundColor:darkMode?'#242938':'#FFFFFF',gap:12}}><Text style={{fontSize:16,fontWeight:'800',textAlign:'right',color:darkMode?'#FFFFFF':'#18324F'}}>{tr('المظهر','Appearance')}</Text>
 <TouchableOpacity onPress={()=>setDarkMode(!darkMode)} style={{padding:14,borderRadius:12,backgroundColor:darkMode?'#353D50':'#EEF2FF'}}><Text style={{fontWeight:'800',textAlign:'right',color:darkMode?'#FFFFFF':'#18324F'}}>{tr(darkMode?'🌙 الوضع الداكن · تشغيل':'☀️ الوضع الداكن · إيقاف',darkMode?'🌙 Dark mode · On':'☀️ Dark mode · Off')}</Text></TouchableOpacity>
 <Text style={{fontSize:16,fontWeight:'800',textAlign:'right',color:darkMode?'#FFFFFF':'#18324F'}}>{tr('اللغة','Language')}</Text>{['ar','en'].map(code=><TouchableOpacity key={code} onPress={()=>setLanguage(code)} style={{padding:14,borderRadius:12,borderWidth:1,borderColor:language===code?'#16A6A1':'transparent',backgroundColor:darkMode?'#353D50':'#EEF2FF'}}><Text style={{textAlign:'right',fontWeight:'800',color:darkMode?'#FFFFFF':'#18324F'}}>{code==='ar'?'العربية':'English'} {language===code?'✓':''}</Text></TouchableOpacity>)}<Text style={{fontSize:12,textAlign:'right',color:darkMode?'#CBD5E1':'#61758A'}}>{tr('العربية هي اللغة الافتراضية عند أول تثبيت.','Arabic is the default language for new installations.')}</Text></View></ScrollView></SafeAreaView>;
}