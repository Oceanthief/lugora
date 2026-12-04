import Image from "next/image";
import type { CSSProperties } from "react";

import { strings } from "@/content/pt-BR";
import { iconPathsFor } from "@/lib/category-icons";

import type { Photo } from "./dados";

const text = strings.prototypes;

/**
 * A foto de um lugar, recortada para encher a caixa. Sem foto, aparece o
 * ícone da categoria num fundo âmbar: o mesmo espaço, para comparar as telas
 * antes de as fotos chegarem.
 *
 * `decorative` serve quando o nome do lugar já está escrito ao lado: o leitor
 * de tela não lê a mesma coisa duas vezes.
 */
export function PlacePhoto({
  photo,
  category,
  name,
  sizes,
  thumb = false,
  decorative = false,
  eager = false,
  className = "",
  iconClassName = "size-8",
}: {
  photo?: Photo;
  category: string | null;
  name: string;
  /** Largura da foto na tela, para o navegador baixar o tamanho certo. */
  sizes: string;
  thumb?: boolean;
  decorative?: boolean;
  /** A foto principal da tela (a capa, o primeiro cartão): carrega sem esperar a rolagem. */
  eager?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {photo ? (
        <Image
          src={thumb ? photo.thumb : photo.src}
          alt={decorative ? "" : text.photoOf(name)}
          fill
          sizes={sizes}
          loading={eager ? "eager" : undefined}
          className="object-cover"
        />
      ) : (
        <span
          role={decorative ? undefined : "img"}
          aria-label={decorative ? undefined : text.noPhoto(name)}
          aria-hidden={decorative ? true : undefined}
          className="flex size-full items-center justify-center bg-linear-to-br from-glow to-level-2 text-on-glow"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`opacity-70 ${iconClassName}`}
          >
            {iconPathsFor(category).map((path) => (
              <path key={path} d={path} />
            ))}
          </svg>
        </span>
      )}
    </span>
  );
}

/** Avatar com as iniciais: as pessoas da demonstração não têm foto de rosto. */
export function Avatar({ initials, className = "size-10 text-sm" }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-glow font-semibold text-on-glow ${className}`}
    >
      {initials}
    </span>
  );
}

/** Bloco cinza do carregamento, no formato do que vai aparecer. */
export function Bone({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" style={style} className={`block bg-line motion-safe:animate-pulse ${className}`} />;
}
