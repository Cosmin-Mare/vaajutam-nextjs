import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage } from "pdf-lib";
import { buildForm230FieldData, textAndCoordinates } from "@/lib/cnp";
import { errorLabel } from "@/lib/error-label";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import { signatureStrokes } from "@/lib/signature-strokes";

const fontSize = 11;

/** Room in the boxes people type into, in points. A longer text is written smaller. */
const boxWidths: Partial<Record<string, number>> = { nume: 188, prenume: 250, judet: 61, localitate: 143 };

/** The four boxes next to "Anul". The template leaves them empty. */
const yearBoxes = { x: 305.7, y: 727.4, step: 17.735, size: 12 };

/**
 * Centred on the "Semnătură contribuabil" box (134 × 15 points). Taller than the box, as people sign
 * on paper, but clear of the text above and below.
 */
const signatureArea = { centreX: 204.9, centreY: 107.8, width: 130, height: 24 };

const assetsDir = path.join(process.cwd(), "assets");

function templatePath() {
  return path.join(assetsDir, "Formular_donatie.pdf");
}

function getHelvetica() {
  return StandardFonts.Helvetica;
}

/** Plain forms that Unicode does not give, because the stroke in ł is not an accent. */
const plain: Record<string, string> = {
  Ł: "L", ł: "l", Đ: "D", đ: "d", Ħ: "H", ħ: "h", Ŋ: "N", ŋ: "n", Ə: "A", ə: "a", ı: "i",
  "\u2010": "-", "\u2011": "-",
};

/**
 * Helvetica only has Western European letters, and drawText throws on any other. So letters it lacks
 * become plain ones (ő → o, ş → s, ł → l), and signs without a plain form, such as emoji, are left out.
 */
function printable(font: PDFFont, text: string): string {
  const known = new Set(font.getCharacterSet());
  const has = (ch: string) => known.has(ch.codePointAt(0)!);
  return [...text.replace(/\s/g, " ")]
    .flatMap((ch) => (has(ch) ? ch : [...(plain[ch] ?? ch.normalize("NFD"))].filter(has)))
    .join("");
}

async function embedSignature(pdfDoc: PDFDocument, png: Uint8Array): Promise<PDFImage> {
  let strokes: Uint8Array | null;
  try {
    strokes = signatureStrokes(png);
  } catch (e) {
    // The background would show, but the form is not lost.
    console.error("[pdf-donation] signature background not removed", errorLabel(e));
    strokes = png;
  }
  if (!strokes) throw new Error("The signature is empty");
  return pdfDoc.embedPng(strokes);
}

type Body = Parameters<typeof buildForm230FieldData>[0];

export async function generateDonationPdf(semnaturaBase64: string, body: Body): Promise<Uint8Array> {
  const pdfBytes = fs.readFileSync(templatePath());
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const firstPage = pages[0]!;
  const pageHeight = firstPage.getHeight();
  const helveticaFont = await pdfDoc.embedFont(getHelvetica());
  const data = buildForm230FieldData(body);

  for (const key of Object.keys(textAndCoordinates)) {
    const k = key as keyof typeof textAndCoordinates;
    const [x, y] = textAndCoordinates[k]!;
    const text = printable(helveticaFont, (data as Record<string, string>)[k] ?? "");
    // Letter by letter: measured whole, pairs such as "AV" count as closer than the PDF shows them.
    const width = [...text].reduce((sum, ch) => sum + helveticaFont.widthOfTextAtSize(ch, fontSize), 0);
    const room = boxWidths[k] ?? width;
    firstPage.drawText(text, {
      x,
      y: pageHeight - y,
      size: width > room ? (fontSize * room) / width : fontSize,
      font: helveticaFont,
      color: rgb(0, 0, 0),
    });
  }

  [...String(FORM230_CAMPAIGN.incomeYear)].forEach((digit, i) => {
    firstPage.drawText(digit, {
      x: yearBoxes.x + i * yearBoxes.step,
      y: yearBoxes.y,
      size: yearBoxes.size,
      font: helveticaFont,
      color: rgb(0, 0, 0),
    });
  });

  const signature = semnaturaBase64.replace(/^data:image\/\w+;base64,/, "");
  const sigImage = await embedSignature(pdfDoc, Buffer.from(signature, "base64"));
  const { width, height } = sigImage.scaleToFit(signatureArea.width, signatureArea.height);
  firstPage.drawImage(sigImage, {
    x: signatureArea.centreX - width / 2,
    y: signatureArea.centreY - height / 2,
    width,
    height,
  });
  return pdfDoc.save();
}
