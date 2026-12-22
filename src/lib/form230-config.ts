/**
 * The current Formular 230 campaign. This is the only place to change for a new one:
 * the pages, the PDF, the saved `taxYear` (`an` in B230) and the duplicate check read it.
 * Saved forms keep the year they were sent with.
 */
export const FORM230_CAMPAIGN = {
  /** Year in which the forms are filed with ANAF. */
  campaignYear: 2027,
  /** Year of the income whose tax is redirected. */
  incomeYear: 2026,
  /** Last day to file with ANAF. */
  legalDeadline: "2027-05-25",
  /** Last day we take forms, so there is time to file them. */
  internalDeadline: "2027-05-20",
} as const;

export const FORM230_ORG = {
  nameXml: "ASOCIATIA VA AJUTAM DIN DEJ",
  nameDisplay: "Asociația Vă Ajutăm din Dej",
  cui: "42960042",
  ibanRon: "RO37BTRLRONCRT0565463401",
  email: "contact@vaajutamdindej.ro",
  phone: "0723290245",
  address: "Strada Unirii 13, Bl. D1, Ap. 11, Dej, 405200, Cluj",
} as const;
