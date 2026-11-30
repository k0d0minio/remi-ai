/** `@remi/practice` renders this page: the product app shows the same one (REM-218). */
export { default } from "@remi/practice/pages/patients/questionnaire";

/** Reads the database on every hit — never prerendered. */
export const dynamic = "force-dynamic";
