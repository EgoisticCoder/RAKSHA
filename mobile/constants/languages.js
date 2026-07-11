export const LANGUAGES = [
  { code: 'hi', label: 'हिंदी', sarvamCode: 'hi-IN' },
  { code: 'bn', label: 'বাংলা', sarvamCode: 'bn-IN' },
  { code: 'ta', label: 'தமிழ்', sarvamCode: 'ta-IN' },
  { code: 'te', label: 'తెలుగు', sarvamCode: 'te-IN' },
  { code: 'mr', label: 'मराठी', sarvamCode: 'mr-IN' },
  { code: 'gu', label: 'ગુજરાતી', sarvamCode: 'gu-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ', sarvamCode: 'kn-IN' },
  { code: 'en', label: 'English', sarvamCode: 'en-IN' },
];

export const LANGUAGE_STORAGE_KEY = '@raksha/language';

export function getSarvamCode(langCode) {
  const lang = LANGUAGES.find((l) => l.code === langCode);
  return lang?.sarvamCode || 'en-IN';
}

export function getDefaultLanguage() {
  return LANGUAGES[0];
}
