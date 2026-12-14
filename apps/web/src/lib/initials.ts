// "Quan Hieu" -> "QH", "Trịnh Quân Hiếu" -> "TH", "hieu" -> "H", "" -> "?"
export function getInitials(name: string): string {
  const words = name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";

  const firstLetter = (word: string) => Array.from(word)[0];
  const first = firstLetter(words[0]);
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : "";
  return (first + last).toUpperCase();
}