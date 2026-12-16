import { CategoryIcon } from "@/components/category-icon";
import { strings } from "@/content/pt-BR";
import { categoryLabel } from "@/lib/category-label";

/**
 * Ícone, nome do lugar e "categoria em cidade". Usado nas listas, com os dados
 * de demonstração (feed) e os do banco (Quero ir).
 */
export function PlaceSummary({
  place,
  city,
}: {
  place: { name: string; category: string | null };
  city: { name: string };
}) {
  return (
    <div className="flex items-center gap-3">
      <CategoryIcon category={place.category} />
      <div className="min-w-0">
        <p className="truncate text-lg font-semibold leading-tight">{place.name}</p>
        <p className="text-sm text-ink-muted">{strings.placeIn(categoryLabel(place.category), city.name)}</p>
      </div>
    </div>
  );
}
