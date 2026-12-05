import React, { useContext, useMemo, useState } from 'react';
import { AppPreferencesContext } from '../context/AppPreferencesContext';
import { ScrollView, TextInput, TouchableOpacity, View, StyleSheet } from 'react-native';
import Text from './AppText';
import { COLORS } from '../theme/colors';
import { filterAreaOptions, isReservedAreaLabel } from '../utils/area-helpers';

export default function AreaPicker({ label, options = [], value, onChange, multiple = false, maxSelections = 30, inputRef, technicianCounts = {} }) {
  const { language = 'ar', darkMode = false } = useContext(AppPreferencesContext);
  const en = language === 'en';
  const palette = { text: darkMode ? '#F1F5F9' : COLORS.text, muted: darkMode ? '#B8C4D6' : COLORS.placeholder, border: darkMode ? '#344155' : COLORS.border, card: darkMode ? '#151C29' : COLORS.white };
  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(multiple);
  const selected = multiple
    ? (Array.isArray(value) ? value.filter(area => !isReservedAreaLabel(area)) : [])
    : (value && !isReservedAreaLabel(value) ? [value] : []);
  const filtered = useMemo(() => filterAreaOptions(options, query), [options, query]);

  const toggleArea = area => {
    if (!multiple) {
      onChange?.(area);
      setQuery('');
      setShowResults(false);
      return;
    }
    const exists = selected.includes(area);
    if (exists) onChange?.(selected.filter(item => item !== area));
    else if (selected.length < maxSelections) onChange?.([...selected, area]);
  };

  return (
    <View style={[styles.container,{direction:en?'ltr':'rtl'}]}>
      {label ? <Text style={[styles.label,{color:palette.text,textAlign:en?'left':'right'}]}>{label}</Text> : null}
      {multiple && selected.length ? (
        <View style={styles.chips}>
          {selected.map(area => (
            <TouchableOpacity key={area} accessibilityRole="button" accessibilityLabel={(en ? 'Remove ' : 'إزالة ') + area}
              onPress={() => toggleArea(area)} style={[styles.chip,darkMode&&{backgroundColor:'#283449',borderColor:palette.border}]}>
              <Text style={[styles.chipText,darkMode&&{color:palette.text}]}>{area}  ×</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      {multiple ? <TextInput
        ref={inputRef}
        value={query}
        onChangeText={value => { setQuery(value); setShowResults(true); }}
        onFocus={() => setShowResults(true)}
        placeholder={en ? "Search area or district" : "ابحث عن المنطقة أو الحي"}
        placeholderTextColor={palette.muted}
        style={[styles.search,{backgroundColor:palette.card,borderColor:palette.border,color:palette.text}]}
        textAlign={en?"left":"right"}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={en?"Search areas":"البحث عن منطقة"}
      /> : (
        <TouchableOpacity onPress={() => setShowResults(open => !open)} accessibilityRole="button"
          accessibilityState={{ expanded: showResults }}
          style={[styles.pickerToggle,{backgroundColor:palette.card,borderColor:palette.border}]}>
          <Text style={[styles.pickerToggleText,{color:selected.length?palette.text:palette.muted}]}>{selected[0] || (en ? 'Choose area' : 'اختر المنطقة')}</Text>
          <Text style={[styles.pickerChevron,{color:palette.muted}]}>{showResults ? '⌃' : '⌄'}</Text>
        </TouchableOpacity>
      )}
      {showResults ? (
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={[styles.results,{backgroundColor:palette.card,borderColor:palette.border}]} contentContainerStyle={styles.resultsContent}>
          {filtered.length ? filtered.map(area => {
            const active = selected.includes(area);
            const limitReached = multiple && !active && selected.length >= maxSelections;
            return (
              <TouchableOpacity key={area} disabled={limitReached} onPress={() => toggleArea(area)}
                accessibilityRole={multiple ? 'checkbox' : 'button'}
                accessibilityState={{ checked: active, disabled: limitReached }}
                style={[styles.option, active && styles.optionActive, limitReached && styles.optionDisabled,darkMode&&{borderBottomColor:palette.border},active&&darkMode&&{backgroundColor:'#29364B'}]}>
                <View style={styles.optionMain}><Text style={[styles.optionText, active && styles.optionTextActive,darkMode&&{color:palette.text}]}>{area}</Text>{!multiple ? <Text style={styles.technicianCount}>{Number(technicianCounts?.[area] || 0)} فني</Text> : null}</View>
                <Text style={[styles.check, active && styles.checkActive]}>{active ? '✓' : multiple ? '＋' : (en ? 'Select' : 'اختيار')}</Text>
              </TouchableOpacity>
            );
          }) : <Text style={[styles.empty,{color:palette.muted}]}>{en ? 'No matching areas found.' : 'لا توجد مناطق مطابقة للبحث.'}</Text>}
        </ScrollView>
      ) : null}
      {multiple ? <Text style={[styles.hint,{color:palette.muted}]}>{en ? `${selected.length} of ${maxSelections} areas selected (maximum).` : `تم اختيار ${selected.length} من ${maxSelections} منطقة كحد أقصى.`}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12, gap: 8 },
  label: { color: COLORS.text, fontSize: 13, fontWeight: '900', textAlign: 'right' },
  search: { minHeight: 46, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 13, color: COLORS.text, backgroundColor: COLORS.white, fontSize: 13, fontWeight: '700' },
  results: { maxHeight: 218, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, backgroundColor: COLORS.white },
  resultsContent: { padding: 6 },
  option: { minHeight: 42, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 9, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  optionMain: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  technicianCount: { color: COLORS.navy, fontSize: 10, fontWeight: '900', backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  optionActive: { backgroundColor: '#EEF2FF' },
  optionDisabled: { opacity: 0.35 },
  optionText: { flex: 1, color: COLORS.text, textAlign: 'right', fontSize: 12, fontWeight: '700' },
  optionTextActive: { color: COLORS.navy, fontWeight: '900' },
  check: { color: COLORS.muted, minWidth: 35, textAlign: 'left', fontSize: 12, fontWeight: '900' },
  checkActive: { color: COLORS.navy },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { color: COLORS.navy, fontSize: 11, fontWeight: '800' },
  selectedSingle: { minHeight: 42, borderRadius: 10, backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE', paddingHorizontal: 12, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  pickerToggle: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  pickerToggleText: { fontSize: 13, fontWeight: '800', textAlign: 'right' },
  pickerChevron: { fontSize: 18, fontWeight: '900' },
  selectedText: { color: COLORS.navy, fontWeight: '900', fontSize: 12 },
  changeText: { color: COLORS.navy, fontSize: 11, fontWeight: '900' },
  empty: { padding: 14, color: COLORS.muted, textAlign: 'center', fontSize: 12 },
  hint: { color: COLORS.muted, textAlign: 'right', fontSize: 10, fontWeight: '700' },
});
