/**
 * Question-bank subject name  ->  the names the app uses for it
 * (JAMB and WAEC/NECO lists spell some subjects differently).
 * Subjects not listed here use the same name in both places.
 */
export const BANK_TO_APP: Record<string, string[]> = {
  'Use of English': ['English', 'English Language'],
  'Principles of Accounts': ['Accounting', 'Financial Accounting'],
  'Computer Studies': ['Computer Studies / ICT'],
  'Physical and Health Education': ['Health / Physical Education'],
  'Home Economics': ['Food and Nutrition'],
  'Literature in English': ['Literature in English', 'Literature-in-English'],
};

/** App subject name -> the name used in the question bank. */
export function bankName(appName: string): string {
  for (const [bank, apps] of Object.entries(BANK_TO_APP)) {
    if (apps.includes(appName)) return bank;
  }
  return appName;
}

/** Bank subject name -> every app name it should appear under. */
export function appNames(bank: string): string[] {
  return BANK_TO_APP[bank] ?? [bank];
}
