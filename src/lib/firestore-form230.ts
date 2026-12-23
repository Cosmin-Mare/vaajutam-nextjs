import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { errorLabel } from "@/lib/error-label";
import { getAdminApp } from "@/lib/firebase-admin";
import { FORM230_CAMPAIGN } from "@/lib/form230-config";
import type { Form230Duration, Form230Status } from "@/lib/form230-types";

function form230Collection(): string {
  return process.env.FIRESTORE_FORM230_COLLECTION?.trim() || "form230_submissions";
}

function db() {
  return getFirestore(getAdminApp());
}

export type Form230Insert = {
  nume: string;
  prenume: string;
  initiala: string;
  cnp: string;
  email: string;
  telefon: string;
  localitate: string;
  judet: string;
  strada: string;
  numar: string;
  durationYears: Form230Duration;
  consentGdpr: boolean;
  consentAnafShare: boolean;
  consentNewsletter: boolean;
  signaturePng: string;
  pdfBase64: string;
  source: "web" | "230";
};

export async function form230CnpExistsForTaxYear(
  cnp: string,
  taxYear: number = FORM230_CAMPAIGN.incomeYear
): Promise<boolean> {
  const snap = await db().collection(form230Collection()).where("cnp", "==", cnp).limit(25).get();
  return snap.docs.some((d) => Number(d.data().taxYear) === taxYear);
}

export async function firestoreInsertForm230(input: Form230Insert): Promise<string> {
  const ref = db().collection(form230Collection()).doc();
  const status: Form230Status = "nou";
  await ref.set({
    taxYear: FORM230_CAMPAIGN.incomeYear,
    campaignYear: FORM230_CAMPAIGN.campaignYear,
    nume: input.nume,
    prenume: input.prenume,
    initiala: input.initiala,
    cnp: input.cnp,
    email: input.email,
    telefon: input.telefon,
    localitate: input.localitate,
    judet: input.judet,
    strada: input.strada,
    numar: input.numar,
    durationYears: input.durationYears,
    consentGdpr: input.consentGdpr,
    consentAnafShare: input.consentAnafShare,
    consentNewsletter: input.consentNewsletter,
    signaturePng: input.signaturePng,
    pdfBase64: input.pdfBase64,
    hasPdf: true,
    status,
    source: input.source,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}

/** Never throws: the form is complete without the number of its copy in Google Drive. */
export async function firestoreAddForm230DriveCopy(id: string, driveFileId: string): Promise<void> {
  try {
    await db().collection(form230Collection()).doc(id).update({ driveFileId });
  } catch (e) {
    console.error("[firestore-form230] Drive copy not noted", { id, driveFileId, error: errorLabel(e) });
  }
}
