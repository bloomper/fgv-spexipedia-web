import { Fragment } from "react";
import { personLabel, personNameParts, type PersonLike } from "@/utils/wiki";

/** A nickname set off from the name around it: in italics, between quotes that step back a little. */
function Nickname({ children }: { children: string }) {
  return (
    <span
      className="italic"
      data-nickname=""
    >
      <span className="opacity-60">”</span>
      {children}
      <span className="opacity-60">”</span>
    </span>
  );
}

/**
 * A spexare as the viewer may see them, linked to Spexregister for those who can open it there: the nicknames between
 * the given names and the surname, set off (`personNameParts`). A visitor sees the nickname alone, plain, or several
 * set off from each other. Renders nothing when there is nothing to show (a visitor and a spexare without a nickname).
 */
export function PersonName({ person }: { person: PersonLike | null | undefined }) {
  const parts = personNameParts(person);

  if (!parts) {
    return null;
  }
  const words = [
    ...(parts.first ? [parts.first] : []),
    ...(parts.first || parts.nicknames.length > 1
      ? parts.nicknames.map((nickname) => <Nickname key={nickname}>{nickname}</Nickname>)
      : parts.nicknames),
    ...(parts.last ? [parts.last] : []),
  ];
  const label = words.map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {word}
    </Fragment>
  ));

  return person?.url ? (
    <a
      href={person.url}
      className="hover:text-link"
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  ) : (
    <span>{label}</span>
  );
}

/**
 * People in a row, comma separated, leaving out those not shown.
 */
export function PersonList({ people }: { people: readonly (PersonLike | null | undefined)[] }) {
  const shown = people.filter((person) => personLabel(person));

  return (
    <>
      {shown.map((person, index) => (
        <span key={person?.id ?? index}>
          {index > 0 && ", "}
          <PersonName person={person} />
        </span>
      ))}
    </>
  );
}

type Credit = { name?: string | null; person?: PersonLike | null };

/**
 * Credits: spexare as above, people outside FGV by their name.
 */
export function CreditList({ credits }: { credits: readonly Credit[] }) {
  const shown = credits.filter((credit) => personLabel(credit.person) || credit.name);

  return (
    <>
      {shown.map((credit, index) => (
        <span key={index}>
          {index > 0 && ", "}
          {credit.person ? <PersonName person={credit.person} /> : credit.name}
        </span>
      ))}
    </>
  );
}
