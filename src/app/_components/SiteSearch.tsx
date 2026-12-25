"use client";

import { useRouter } from "next/navigation";
import {
  createHttpPlaceRepository,
  placePath,
  PlaceSearch,
  searchPlaces,
} from "@/features/place-search";
import { createApiClient } from "@/shared/http/apiClient";

const repository = createHttpPlaceRepository(createApiClient({ baseUrl: "" }), "/ara");
const search = (query: string, signal: AbortSignal) => searchPlaces(repository, query, signal);

/** Arama kutusunu sitenin adreslerine bağlar. */
export function SiteSearch({ size = "compact" }: { readonly size?: "large" | "compact" }) {
  const router = useRouter();
  return (
    <PlaceSearch size={size} search={search} onPick={(place) => router.push(placePath(place))} />
  );
}
