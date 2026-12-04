import type { Metadata } from "next";

import { strings } from "@/content/pt-BR";

import { myPlaces } from "../dados";
import { Bone } from "../foto";
import { PrototypeFrame } from "../quadro";
import { PrototypeMap } from "./mapa-prototipo";

const text = strings.prototypes;

export const metadata: Metadata = {
  title: `${text.title}: ${text.screens.map.title}`,
  robots: { index: false },
};

export default function MapPrototypePage() {
  const places = myPlaces();
  return (
    <PrototypeFrame
      screen={text.screens.map.title}
      names={{ a: text.screens.map.a, b: text.screens.map.b }}
      versions={{
        a: <PrototypeMap places={places} pinStyle="photos" />,
        b: <PrototypeMap places={places} pinStyle="pills" />,
      }}
      skeleton={<MapSkeleton />}
    />
  );
}

/** Onde estão os pinos no carregamento, em % da tela. */
const BONE_PINS = [
  { top: "28%", left: "18%" },
  { top: "36%", left: "56%" },
  { top: "48%", left: "30%" },
  { top: "22%", left: "70%" },
  { top: "56%", left: "64%" },
];

function MapSkeleton() {
  return (
    <section aria-busy="true" className="absolute inset-0 bg-canvas">
      <h1 className="sr-only">{text.loading}</h1>
      <div className="absolute top-4 left-4 flex gap-2">
        <Bone className="h-11 w-52 rounded-control" />
        <Bone className="h-11 w-28 rounded-control lg:hidden" />
      </div>
      {BONE_PINS.map((position) => (
        <Bone key={`${position.top}-${position.left}`} style={position} className="absolute size-16 rounded-2xl lg:ml-40" />
      ))}
      <div className="absolute top-20 bottom-6 left-4 hidden w-80 flex-col gap-3 rounded-card border border-line bg-surface p-4 lg:flex">
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="flex items-center gap-3">
            <Bone className="size-12 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-4 w-3/4 rounded-control" />
              <Bone className="h-3 w-1/3 rounded-control" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
