"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Combobox.module.css";

export interface ComboboxProps<T> {
  readonly label: string;
  /** Etiket ekranda görünmesin (ör. dar üst bant); ekran okuyucu yine okur. */
  readonly labelHidden?: boolean;
  readonly placeholder: string;
  readonly size?: "large" | "compact";
  /** Kutudaki metin; öneriler kullanıcı yazarken gösterilir. */
  readonly value: string;
  readonly suggesting: boolean;
  readonly items: readonly T[];
  readonly itemKey: (item: T) => string | number;
  readonly renderItem: (item: T) => ReactNode;
  /** Öneri yokken listede yazan metin; `null` ise liste açılmaz. */
  readonly emptyText: string | null;
  /** Önerilerin altındaki not (ör. daha fazlası olduğu). */
  readonly note?: string | null;
  readonly onInput: (text: string) => void;
  readonly onPick: (item: T) => void;
  readonly onClear: () => void;
  /** Kutudan çıkıldı ya da Escape'e basıldı. */
  readonly onDismiss: () => void;
}

/**
 * Yazdıkça öneri veren seçim kutusu (WAI-ARIA combobox). Ok tuşları ve Enter ile ya da dokunarak
 * seçilir; neyin aranacağını ve seçilince ne olacağını kullanan bileşen belirler.
 */
export function Combobox<T>({
  label,
  labelHidden = false,
  placeholder,
  size = "compact",
  value,
  suggesting,
  items,
  itemKey,
  renderItem,
  emptyText,
  note = null,
  onInput,
  onPick,
  onClear,
  onDismiss,
}: ComboboxProps<T>) {
  const id = useId();
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const activeOption = useRef<HTMLLIElement>(null);
  const current = items[active];
  const open = suggesting && (items.length > 0 || emptyText !== null);
  const optionId = (index: number): string => `${id}-${index}`;

  const early = useRef({ value, onInput });
  useEffect(() => {
    // Yavaş hatta ziyaretçi sayfa hazır olmadan yazmış olabilir; yazdığı kaybolmaz, aranır.
    const typed = input.current?.value ?? "";
    if (typed && typed !== early.current.value) {
      early.current.onInput(typed);
    }
  }, []);

  useEffect(() => {
    // Ok tuşlarıyla gezilen öneri listenin dışında kalmasın.
    activeOption.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  function pick(item: T): void {
    setActive(0);
    onPick(item);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      onDismiss();
      return;
    }
    if (!open || items.length === 0) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + items.length) % items.length);
    } else if (event.key === "Enter" && current !== undefined) {
      event.preventDefault();
      pick(current);
    }
  }

  return (
    <div className={size === "large" ? styles.large : styles.compact}>
      <label htmlFor={`${id}-input`} className={labelHidden ? "visually-hidden" : styles.label}>
        {label}
      </label>
      <div className={styles.field}>
        <input
          ref={input}
          id={`${id}-input`}
          type="text"
          role="combobox"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={value}
          placeholder={placeholder}
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && current !== undefined ? optionId(active) : undefined}
          onChange={(event) => {
            setActive(0);
            onInput(event.target.value);
          }}
          onFocus={(event) => event.target.select()}
          onBlur={onDismiss}
          onKeyDown={onKeyDown}
        />
        {value ? (
          <button
            type="button"
            className={styles.clear}
            aria-label="Aramayı temizle"
            onClick={() => {
              onClear();
              input.current?.focus();
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14">
              <path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </button>
        ) : null}
      </div>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label="Öneriler"
        className={styles.list}
        hidden={!open}
      >
        {items.map((item, index) => (
          <li
            key={itemKey(item)}
            ref={index === active ? activeOption : undefined}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            // Kutu odağını yitirip listeyi kapatmadan önce tıklama işlensin.
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(index)}
            onClick={() => pick(item)}
          >
            {renderItem(item)}
          </li>
        ))}
        {items.length > 0 && note ? (
          <li role="presentation" className={styles.empty}>
            {note}
          </li>
        ) : null}
        {items.length === 0 && emptyText ? (
          <li role="presentation" className={styles.empty}>
            {emptyText}
          </li>
        ) : null}
      </ul>
      <p role="status" className="visually-hidden">
        {open ? (items.length > 0 ? `${items.length} öneri` : emptyText) : ""}
      </p>
    </div>
  );
}
