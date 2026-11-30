/** `@remi/practice` renders this page: the product app shows the same one (REM-217). */
export { default, metadata } from "@remi/practice/pages/patients/list";

/** Reads the database on every hit — never prerendered. */
export const dynamic = "force-dynamic";
