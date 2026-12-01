/**
 * The resolved protocol, the one reader of the protocol of a patient — REM-212.
 * The contracts are `protocole/01-resoudre` and `protocole/02-contradictions`
 * of `@remi/agent`. The two pure functions below are what the recap of the
 * activation calls: it reads no flow and writes no journal. A flow of REMI
 * calls `runProtocolStages` of `./stages` instead.
 */

export { findContradictions } from "./contradictions";
export { resolveProtocol } from "./resolve";
