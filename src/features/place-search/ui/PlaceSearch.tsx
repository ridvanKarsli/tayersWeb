"use client";

import { useEffect, useState } from "react";
import { RISK_COLORS } from "@/shared/assessment/assessment";
import type { Loaded } from "@/shared/lib/result";
import { Combobox } from "@/shared/ui/Combobox";
import { isSearchable, placeContext, type Place } from "../domain/place";
import styles from "./PlaceSearch.module.css";

const DEBOUNCE_MS = 150;
/** Sunucu en çok bu kadar öneri döndürür. */
const PAGE_SIZE = 10;
const MORE_NOTE = "Daha fazlası olabilir; ilçenin ya da ilin adını da yazın.";

type Outcome = Loaded<readonly Place[]>;

export interface PlaceSearchProps {
  readonly size?: "large" | "compact";
  readonly search: (query: string, signal: AbortSignal) => Promise<Outcome>;
  readonly onPick: (place: Place) => void;
}

/** Türkiye'nin bütün illeri, ilçeleri ve yerleşimleri arasında arama. */
export function PlaceSearch({ size = "compact", search, onPick }: PlaceSearchProps) {
  const [query, setQuery] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [answer, setAnswer] = useState<{ query: string; outcome: Outcome } | null>(null);

  useEffect(() => {
    if (!isSearchable(query)) {
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void search(query, controller.signal).then((outcome) => {
        if (!controller.signal.aborted) {
          setAnswer({ query, outcome });
        }
      });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, search]);

  // Yeni harfin yanıtı gelene kadar önceki öneriler ekranda kalır; liste kırpışmaz.
  const outcome = isSearchable(query) ? (answer?.outcome ?? null) : null;
  const settled = answer?.query === query;

  function reset(): void {
    setQuery("");
    setAnswer(null);
    setSuggesting(false);
  }

  return (
    <Combobox
      label="Köy, mahalle, ilçe ya da il arayın"
      labelHidden={size === "compact"}
      placeholder={size === "large" ? "Örneğin Mesudiye, Datça" : "Köy, ilçe ya da il arayın"}
      size={size}
      value={query}
      suggesting={suggesting}
      items={outcome?.ok ? outcome.value : []}
      itemKey={(place) =>
        `${place.kind}/${place.provinceSlug}/${place.districtSlug ?? ""}/${place.slug}`
      }
      renderItem={(place) => <PlaceOption place={place} />}
      emptyText={settled && outcome ? emptyText(outcome) : null}
      note={outcome?.ok && outcome.value.length >= PAGE_SIZE ? MORE_NOTE : null}
      onInput={(text) => {
        setQuery(text);
        setSuggesting(true);
      }}
      onPick={(place) => {
        reset();
        onPick(place);
      }}
      onClear={reset}
      onDismiss={() => setSuggesting(false)}
    />
  );
}

function emptyText(outcome: Outcome): string {
  return outcome.ok
    ? "Bu adla yer bulunamadı. Yazımı denetleyin ya da ilçenin adını deneyin."
    : "Arama şu anda çalışmıyor. Aşağıdaki listeden ilinizi seçebilirsiniz.";
}

function PlaceOption({ place }: { readonly place: Place }) {
  return (
    <span className={styles.option}>
      <span className={styles.name}>{place.name}</span>
      <span className={styles.context}>{placeContext(place)}</span>
      {place.riskClass ? (
        <span className={styles.risk}>
          <span style={{ background: RISK_COLORS[place.riskClass] }} aria-hidden="true" />
          {place.riskClass} risk
        </span>
      ) : null}
    </span>
  );
}
