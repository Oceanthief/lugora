import { strings } from "@/content/pt-BR";
import { newPlaceCategoryGroups, type NewPlaceCategoryGroup } from "@/lib/categories";

const text = strings.register.newPlace;

/** As categorias que dá para escolher, por grupo, para dentro de um <select>. */
export function CategoryOptions() {
  return (
    <>
      <option value="">{text.categoryPlaceholder}</option>
      {(Object.keys(newPlaceCategoryGroups) as NewPlaceCategoryGroup[]).map((group) => (
        <optgroup key={group} label={text.categoryGroups[group]}>
          {newPlaceCategoryGroups[group].map((option) => (
            <option key={option} value={option}>
              {strings.categories[option]}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
