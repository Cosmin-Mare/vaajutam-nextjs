let pdfBase64: string | null = null;

/**
 * Carries the generated PDF from the form to the thank-you page in memory only,
 * so it never reaches the URL or the browser's storage. A refresh drops it.
 */
export function keepForm230Pdf(base64: string) {
  pdfBase64 = base64;
}

export function takeForm230Pdf(): Blob | null {
  if (!pdfBase64) return null;
  const bytes = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
  pdfBase64 = null;
  return new Blob([bytes], { type: "application/pdf" });
}
