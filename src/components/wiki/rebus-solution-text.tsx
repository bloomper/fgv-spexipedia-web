import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";

/** A rebus's solution in words, closed at first so that a reader can try the rebus. */
export function RebusSolutionText({ text }: { text: string }) {
  const t = useTranslations("SpexPage");

  return (
    <details className="group border-border bg-card max-w-3xl rounded-lg border">
      <summary className="hover:text-link flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 transition-transform group-open:rotate-90"
          aria-hidden
        />
        {t("solutionText")}
      </summary>
      <p className="px-4 pb-3 text-sm leading-relaxed whitespace-pre-line">{text}</p>
    </details>
  );
}
