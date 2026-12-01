/**
 * The season of a fruit or a vegetable in Belgium — REM-196, Q2 (Jamie,
 * 2026-12-01: « un calendrier fixe, dans le code, avec sa source »).
 *
 * Source: the calendars of fruits and vegetables of the season of Bruxelles
 * Environnement and of the Walloon region (field crops and storage of Belgian
 * production). Morgane has not validated this table.
 *
 * A row names a food as CIQUAL names it before the first comma
 * (« Poireau, cru » → « poireau »), and the months of its season, 1 to 12.
 * The season marks a food. It never removes one. A food with no row has no
 * mark.
 *
 * Isomorphic and pure: no I/O and no clock. The caller gives the day.
 */

type SeasonRow = readonly [name: string, months: readonly number[]];

const range = (from: number, to: number): number[] => {
  const months: number[] = [];
  for (let month = from; ; month = (month % 12) + 1) {
    months.push(month);
    if (month === to) {
      return months;
    }
  }
};

const ALL_YEAR = range(1, 12);

export const FOOD_SEASON_ROWS: readonly SeasonRow[] = [
  // Vegetables.
  ["asperge", range(4, 6)],
  ["aubergine", range(7, 9)],
  ["betterave rouge", range(7, 3)],
  ["brocoli", range(6, 10)],
  ["carotte", ALL_YEAR],
  ["céleri-rave", range(9, 3)],
  ["céleri branche", range(6, 10)],
  ["champignon de Paris", ALL_YEAR],
  ["chicon", range(10, 4)],
  ["endive", range(10, 4)],
  ["chou blanc", range(7, 3)],
  ["chou rouge", range(8, 3)],
  ["chou vert", range(10, 3)],
  ["chou frisé", range(10, 3)],
  ["chou-fleur", range(6, 11)],
  ["chou de Bruxelles", range(10, 2)],
  ["concombre", range(6, 9)],
  ["courgette", range(6, 9)],
  ["épinard", [4, 5, 6, 9, 10, 11]],
  ["fenouil", range(6, 10)],
  ["haricot vert", range(7, 9)],
  ["laitue", range(5, 10)],
  ["mâche", range(10, 3)],
  ["navet", range(10, 3)],
  ["oignon", ALL_YEAR],
  ["panais", range(10, 3)],
  ["petit pois", range(6, 7)],
  ["poireau", range(9, 4)],
  ["poivron", range(7, 9)],
  ["pomme de terre", ALL_YEAR],
  ["potiron", range(9, 12)],
  ["potimarron", range(9, 12)],
  ["radis", range(4, 9)],
  ["rhubarbe", range(4, 6)],
  ["salsifis", range(10, 2)],
  ["tomate", range(6, 9)],
  ["topinambour", range(10, 3)],
  // Fruits.
  ["cassis", [7]],
  ["cerise", range(6, 7)],
  ["coing", range(10, 11)],
  ["fraise", range(5, 8)],
  ["framboise", range(6, 9)],
  ["groseille", range(6, 8)],
  ["mûre", range(8, 9)],
  ["myrtille", range(7, 8)],
  ["poire", range(8, 2)],
  ["pomme", range(8, 4)],
  ["prune", range(7, 9)],
  ["raisin", range(9, 10)],
];

/**
 * The key of a name: the part before the first comma, in lower case, with no
 * accent, and each word with no final « s » or « x ». « Petits pois, crus »
 * and « petit pois » have the same key.
 */
export const seasonKeyOf = (name: string): string =>
  (name.split(",")[0] ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[sx]$/, ""))
    .join(" ");

const SEASONS: ReadonlyMap<string, readonly number[]> = new Map(
  FOOD_SEASON_ROWS.map(([name, months]) => [seasonKeyOf(name), months]),
);

/** The month of a day `YYYY-MM-DD`, 1 to 12, or null. */
const monthOf = (date: string): number | null => {
  const match = /^\d{4}-(\d{2})-\d{2}$/.exec(date);
  const month = match ? Number(match[1]) : NaN;
  return month >= 1 && month <= 12 ? month : null;
};

/** True when the food that CIQUAL names `name` is in season on the day. */
export const isInSeason = (name: string, date: string): boolean => {
  const month = monthOf(date);
  const months = SEASONS.get(seasonKeyOf(name));
  return month !== null && months !== undefined && months.includes(month);
};
