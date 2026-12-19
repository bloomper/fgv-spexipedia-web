/*
 * Small helpers the wiki's pages share, for server and client alike.
 */

export type PersonLike = {
  id?: string | null;
  nickname?: string | null;
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  url?: string | null;
};
export type CreditLike = { name?: string | null; person?: PersonLike | null };

/** Words that belong to the surname that follows them ("von Essen", "af Klint"). */
const SURNAME_PARTICLES = new Set(["af", "av", "da", "de", "del", "der", "di", "du", "la", "le", "van", "von", "zu"]);

const same = (a: string, b: string) => a.trim().toLocaleLowerCase("sv") === b.trim().toLocaleLowerCase("sv");

/**
 * A spexare's name split for showing: the given names, the nicknames to put between them and the surname, and the
 * surname. The server sends the given names and the surname apart (`firstName`, `lastName`, from Spexregister); when
 * it sends only the whole name, the surname is taken as its last word (with a particle such as "von" before it). The
 * nickname field may hold several nicknames, comma separated; each is shown on its own, and one that only repeats a
 * given name or the surname is left out. Visitors get no name, only the nicknames. Null when
 * there is nothing to show.
 */
export type PersonNameParts = { first: string | null; nicknames: string[]; last: string | null };

const wordsOf = (text: string | null | undefined) => (text ?? "").trim().split(/\s+/).filter(Boolean);

/** The given names and the surname: as the server sends them apart, else guessed from the whole name. */
function splitName(person: PersonLike): { first: string | null; last: string | null; words: string[] } {
  const given = wordsOf(person.firstName);
  const surname = wordsOf(person.lastName);

  if (given.length > 0 || surname.length > 0) {
    // A surname alone is shown as the name
    return given.length > 0
      ? { first: given.join(" "), last: surname.join(" ") || null, words: [...given, ...surname] }
      : { first: surname.join(" "), last: null, words: surname };
  }

  const words = wordsOf(person.name);
  let split = words.length > 1 ? words.length - 1 : words.length;

  while (split > 1 && SURNAME_PARTICLES.has(words[split - 1].toLocaleLowerCase("sv"))) {
    split--;
  }
  return { first: words.slice(0, split).join(" ") || null, last: words.slice(split).join(" ") || null, words };
}

export function personNameParts(person: PersonLike | null | undefined): PersonNameParts | null {
  if (!person) {
    return null;
  }
  const { first, last, words } = splitName(person);
  const names = [first, last, ...words].filter((name): name is string => !!name);
  const nicknames: string[] = [];

  for (const nickname of (person.nickname ?? "").split(",").map((n) => n.trim())) {
    if (nickname && !names.some((name) => same(name, nickname)) && !nicknames.some((n) => same(n, nickname))) {
      nicknames.push(nickname);
    }
  }
  if (!first && nicknames.length === 0) {
    return null;
  }
  return { first, nicknames, last };
}

/**
 * How a spexare is shown, as text: the name with the nicknames in quotes between the given names and the surname for
 * members ("Bertil ”Basen” Basson"), the nicknames alone for visitors (who get nothing else from the server). Null when
 * there is nothing to show, e.g. a visitor and a spexare without a nickname. `PersonName` renders the same with the
 * nicknames set off.
 */
export function personLabel(person: PersonLike | null | undefined): string | null {
  const parts = personNameParts(person);

  if (!parts) {
    return null;
  }
  if (!parts.first) {
    return parts.nicknames.join(" ");
  }
  return [parts.first, ...parts.nicknames.map((nickname) => `”${nickname}”`), parts.last].filter(Boolean).join(" ");
}

export function creditLabel(credit: CreditLike | null | undefined): string | null {
  return credit ? (personLabel(credit.person) ?? credit.name ?? null) : null;
}

/**
 * The message for a number's melody: with the original artist in parentheses, or without parentheses when there is no
 * artist. Null without an original title.
 */
export function melodyMessage(number: {
  originalTitle?: string | null;
  originalArtist?: string | null;
}):
  { key: "melody"; values: { title: string } } | { key: "melodyBy"; values: { title: string; artist: string } } | null {
  const title = number.originalTitle?.trim();
  const artist = number.originalArtist?.trim();

  if (!title) {
    return null;
  }
  return artist ? { key: "melodyBy", values: { title, artist } } : { key: "melody", values: { title } };
}

/** "1984" for an original, "1984 (nyuppsättning)" style is left to the pages: here the year and title. */
export function spexLabel(spex: { year: string; title: string }): string {
  return `${spex.title} (${spex.year})`;
}

/** The address of a spex's page. */
export const spexHref = (spex: { slug: string }) => `/spex/${spex.slug}`;

/** Ids of headings and sections on a spex page, for the rail and for links from search. */
export const SECTION_IDS = [
  "overview",
  "group",
  "characters",
  "scenography",
  "manuscript",
  "music",
  "recordings",
  "rebus",
  "vest",
  "board",
  "tasks",
  "images",
  "links",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

/**
 * Whether a list is divided into acts. Many lists, such as every imported list of numbers, do not say which act things
 * are in, and all are then in act 1: a lone "Akt 1" would claim something nobody knows.
 */
export const hasActs = (items: readonly { act: number }[]) => items.some((item) => item.act !== 1);

/** Groups items by a key, keeping the first appearance's order. */
export function groupBy<T, K>(items: readonly T[], key: (item: T) => K): [K, T[]][] {
  const groups = new Map<K, T[]>();

  for (const item of items) {
    const k = key(item);
    const list = groups.get(k);

    if (list) {
      list.push(item);
    } else {
      groups.set(k, [item]);
    }
  }
  return [...groups.entries()];
}

/**
 * A scene as listed on the spex page: its title, after its number unless the title is only a number already
 * ("Scen 3", "Scene 3", "3").
 */
export function sceneLabel(scene: { position: number; title: string }): string {
  return /^(scen|scene)?\s*\d+\.?$/i.test(scene.title.trim()) ? scene.title : `${scene.position}. ${scene.title}`;
}
