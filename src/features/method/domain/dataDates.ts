/** Verilerin günleri; veri henüz yüklenmediyse `null`. */
export interface DataDates {
  /** Sonuçların en son hesaplandığı an. */
  readonly resultsAt: Date | null;
  /** Yol haritasının indirildiği an. */
  readonly roadsAt: Date | null;
  /** Yangın kayıtlarının kapsadığı son gün (`YYYY-MM-DD`). */
  readonly firesUntil: string | null;
  readonly populationYear: number | null;
  /** Resmî listedeki köy ve mahalle sayısı; bir kısmı haritada bulunamaz. */
  readonly registeredPlaces: number | null;
}
