"use client";

import { useState } from "react";
import { describeRisk, type SettlementPoint } from "@/shared/assessment/settlement";
import { Combobox } from "@/shared/ui/Combobox";
import { searchSettlements } from "../domain/provinceMap";
import styles from "./SearchBox.module.css";

const PAGE_SIZE = 10;

export interface SearchBoxProps {
  readonly settlements: readonly SettlementPoint[];
  /** Haritada seçili yerleşim; kutu, kullanıcı yazmıyorsa onun adını gösterir. */
  readonly selected: SettlementPoint | null;
  readonly onPick: (point: SettlementPoint | null) => void;
}

/** İlin yerleşimleri arasında arama. Seçim süzgeç değildir: haritada o yerleşimi açar. */
export function SearchBox({ settlements, selected, onPick }: SearchBoxProps) {
  // `null`: kullanıcı yazmıyor, kutu seçili yerleşimin adını gösterir.
  const [draft, setDraft] = useState<string | null>(null);
  const found = draft === null ? [] : searchSettlements(settlements, draft, PAGE_SIZE);
  return (
    <Combobox
      label="Bu ilde köy ya da mahalle arayın"
      labelHidden
      placeholder="Köy ya da mahalle adı"
      value={draft ?? selected?.name ?? ""}
      suggesting={draft !== null && draft.trim().length > 0}
      items={found}
      itemKey={(point) => point.id}
      renderItem={(point) => (
        <span className={styles.option}>
          <strong>{point.name}</strong>
          <span>
            {point.districtName}, {describeRisk(point)}
          </span>
        </span>
      )}
      emptyText="Bu ilde bu adla yerleşim yok. Yazımı denetleyin."
      note={found.length >= PAGE_SIZE ? "Daha fazlası olabilir; ilçenin adını da yazın." : null}
      onInput={setDraft}
      onPick={(point) => {
        setDraft(null);
        onPick(point);
      }}
      onClear={() => {
        setDraft(null);
        onPick(null);
      }}
      onDismiss={() => setDraft(null)}
    />
  );
}
