/**
 * Facebook posts sometimes use the Unicode "mathematical" alphabets as fake bold or
 * italic (𝑽𝒐𝒍𝒖𝒏𝒕𝒂𝒓𝒊𝒊). Phones without a font for that block show boxes, and screen
 * readers skip or spell them out. Map them back to ordinary letters and rejoin
 * any accents that were typed as separate combining marks.
 */
export function plainLetters(text: string): string {
  if (!/[\u{1D400}-\u{1D7FF}]/u.test(text)) return text;
  return text.replace(/[\u{1D400}-\u{1D7FF}]/gu, (ch) => ch.normalize("NFKC")).normalize("NFC");
}

export function splitPostContent(raw: string): string[] {
  const content = plainLetters(raw);
  let parts = content.split("\\n");
  if (parts.length === 1) {
    parts = content.split("\r");
    if (parts.length === 1) parts = content.split("\n");
  }
  return parts;
}
