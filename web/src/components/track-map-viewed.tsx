"use client";

// Client Component: registra "abriu o mapa" uma vez por abertura, depois que a tela apareceu.

import { useEffect } from "react";

import { trackMapViewed } from "@/app/mapa/actions";

export function TrackMapViewed({ userId }: { userId: string }) {
  useEffect(() => {
    void trackMapViewed(userId);
  }, [userId]);
  return null;
}
