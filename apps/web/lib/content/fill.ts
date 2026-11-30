/**
 * `fill` lives once, in `@remi/practice/questionnaire/fill`: the questionnaire
 * that moved there (REM-218) uses it too. Imported by path rather than through
 * `./index`, so a client island can use it without pulling the dictionary into
 * the browser bundle.
 */
export { fill } from "@remi/practice/questionnaire/fill";
