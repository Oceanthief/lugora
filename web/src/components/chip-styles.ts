/** As pílulas de escolha dos formulários: um input escondido dentro de um rótulo. */
export const chipBase =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink has-checked:border-accent has-disabled:cursor-not-allowed has-disabled:opacity-40 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

/** A escolhida fica em âmbar suave, com contorno âmbar para não depender só da cor. */
export const softChipClass = `${chipBase} has-checked:bg-glow has-checked:text-on-glow`;
