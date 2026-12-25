/** Sistem durumu: veritabanı şema sürümü ve yerel arşivdeki veri kaynakları. */

export interface DataSourceSnapshot {
  readonly source: string;
  readonly downloadedAt: Date;
  readonly license: string;
}

export interface SystemStatus {
  readonly schemaVersion: string;
  readonly dataLoaded: boolean;
  readonly dataSources: readonly DataSourceSnapshot[];
  readonly checkedAt: Date;
}
