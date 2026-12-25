"use client";

import { useState } from "react";
import styles from "./PageActions.module.css";

/** Sayfanın bağlantısını paylaşma ve yazdırma düğmeleri. */
export function PageActions({ title }: { readonly title: string }) {
  const [message, setMessage] = useState("");

  async function share(): Promise<void> {
    const url = window.location.href;
    try {
      // Telefonda paylaşım penceresi açılır; bilgisayarda bağlantı kopyalanır.
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Bağlantı kopyalandı");
    } catch (error) {
      const cancelled = error instanceof DOMException && error.name === "AbortError";
      setMessage(cancelled ? "" : "Kopyalanamadı; bağlantıyı adres çubuğundan alın");
    }
  }

  return (
    <div className={styles.actions}>
      <button type="button" onClick={() => void share()}>
        <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
          <path
            d="M8 10V1.8M5 4.6l3-3 3 3M4 7H2.8v7h10.4V7H12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        Paylaş
      </button>
      <button type="button" onClick={() => window.print()}>
        <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
          <path
            d="M4.5 5.5V2h7v3.5M4.5 11H2.2V5.5h11.6V11h-2.3M4.5 9.2h7V14h-7z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        Yazdır
      </button>
      <span role="status">{message}</span>
    </div>
  );
}
