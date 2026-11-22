/** CNIC and date-of-birth input helpers for sign-up (Pakistani formats). */

/** "3520212345671" → "35202-1234567-1" while typing. */
export function formatCnicInput(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

export const isValidCnic = (text: string) => /^\d{13}$/.test(text.replace(/\D/g, ''));

/** "04051990" → "04-05-1990" while typing. */
export function formatDobInput(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}-${d.slice(2)}`;
  return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
}

/** "DD-MM-YYYY" → "YYYY-MM-DD" if it is a real date of someone aged 18–120, else null. */
export function parseDob(text: string, today = new Date()): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const eighteen = new Date(Date.UTC(today.getFullYear() - 18, today.getMonth(), today.getDate()));
  if (date > eighteen || year < today.getFullYear() - 120) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}
