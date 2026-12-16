import { CategoryIcon } from "@/components/category-icon";
import { strings } from "@/content/pt-BR";
import { isPlaceCategory } from "@/lib/categories";
import { formatDistance } from "@/lib/format";
import { isSelectablePlace, type PlaceResult } from "@/lib/places";

const text = strings.register;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Um lugar para escolher: nas buscas e na pergunta "Você quis dizer…?". */
export function PlaceOption({
  place,
  onChoose,
  distanceText = text.placeDistance,
}: {
  place: PlaceResult;
  onChoose: (place: PlaceResult) => void;
  distanceText?: (distance: string) => string;
}) {
  const known = isPlaceCategory(place.category) ? place.category : null;
  const distance = place.distanceMeters === null ? null : distanceText(formatDistance(place.distanceMeters));
  const selectable = isSelectablePlace(place);
  // O aviso de residencial, logo abaixo, já diz a categoria.
  const details = [known && selectable ? strings.categories[known] : null, distance].filter(Boolean).join(", ");

  const content = (
    <>
      {known ? <CategoryIcon category={known} /> : <span aria-hidden="true" className="size-11 shrink-0" />}
      <span className="min-w-0">
        <span className="block font-medium break-words">{place.name}</span>
        <span className="block text-sm text-ink-muted break-words">{place.address ?? text.placeNoAddress}</span>
        {details ? <span className="block text-sm text-ink-muted">{details}</span> : null}
        {!selectable ? (
          <span className="block text-sm font-medium text-ink-muted">{text.placeResidential}</span>
        ) : !place.isVisitable ? (
          <span className="block text-sm text-ink-muted">{text.placeNotVisitable}</span>
        ) : null}
        {place.isVerified ? null : <UnverifiedBadge />}
      </span>
    </>
  );

  const rowClass = "flex min-h-11 w-full items-start gap-3 rounded-card border border-line px-3 py-2 text-left";

  // Condomínio aparece para quem procura pelo nome, mas não é um botão: não dá para escolher.
  if (!selectable) return <div className={`${rowClass} opacity-70`}>{content}</div>;

  return (
    <button type="button" onClick={() => onChoose(place)} className={`${rowClass} bg-surface ${focusRing}`}>
      {content}
    </button>
  );
}

const badgeClass =
  "mt-1 inline-block rounded-control border border-line px-2 py-0.5 text-xs font-medium text-ink-muted";

/** O selo do lugar criado por alguém e ainda sem a visita de uma segunda pessoa (D6). */
export function UnverifiedBadge() {
  return <span className={badgeClass}>{text.placeUnverified}</span>;
}

/** O selo do lugar que fechou de vez: ele sai da busca e fica no histórico (D2). */
export function ClosedBadge() {
  return <span className={badgeClass}>{strings.placeFlags.closedBadge}</span>;
}
