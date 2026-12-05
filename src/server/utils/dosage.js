// Detects quantities such as "5 ml", "2 kg" or "10 ग्राम". Used so AI output never reads like a chemical prescription.
const DOSAGE_RE =
  /(?:\d|[०-९])+(?:[.,](?:\d|[०-९])+)?\s?(?:ml|mg|gms?|grams?|g|kg|ltr|litres?|liters?|l|cc|मिली|ग्राम|किलो|लीटर)(?![A-Za-z])/i;

export const containsDosage = (text) => DOSAGE_RE.test(String(text ?? ''));

export const DOSAGE_CAUTION = {
  en: 'Please confirm any chemical names or quantities with your local agriculture officer, KVK, or the Kisan Call Centre (1800-180-1551) before using them.',
  hi: 'कृपया किसी भी रसायन का नाम या मात्रा इस्तेमाल करने से पहले अपने स्थानीय कृषि अधिकारी, KVK या किसान कॉल सेंटर (1800-180-1551) से पक्का कर लें।',
};

/** Caution text in the farmer's language; languages without their own text fall back to English. */
export const cautionFor = (language) => DOSAGE_CAUTION[language] ?? DOSAGE_CAUTION.en;
