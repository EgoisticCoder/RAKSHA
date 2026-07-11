import { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANGUAGES, LANGUAGE_STORAGE_KEY } from '../constants/languages';

export default function LanguagePicker({ onChange }) {
  const [selected, setSelected] = useState('hi');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY).then((saved) => {
      if (saved) {
        setSelected(saved);
        onChange?.(saved);
      }
    });
  }, [onChange]);

  const selectLanguage = async (code) => {
    setSelected(code);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    onChange?.(code);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Language / भाषा</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          {LANGUAGES.map((lang) => (
            <Pressable
              key={lang.code}
              style={[styles.pill, selected === lang.code && styles.pillActive]}
              onPress={() => selectLanguage(lang.code)}
            >
              <Text
                style={[
                  styles.pillText,
                  selected === lang.code && styles.pillTextActive,
                ]}
              >
                {lang.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  pillActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  pillText: {
    fontSize: 13,
    color: '#374151',
  },
  pillTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
});
