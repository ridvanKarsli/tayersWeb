/**
 * Başarı ya da beklenen bir başarısızlık. Beklenen hatalar (sunucu kapalı, geçersiz yanıt) istisna
 * olarak fırlatılmaz; tür sistemi çağıranı her iki durumu da ele almaya zorlar.
 */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Sunucudan veri okurken beklenen başarısızlıklar. */
export type LoadFailure = "not-found" | "unreachable" | "invalid-response";

export type Loaded<T> = Result<T, LoadFailure>;
