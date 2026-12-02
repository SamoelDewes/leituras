import type { SVGProps } from "react";

/**
 * Ícone de bandeirinha em cima de um livro fechado (inspirado no ícone "Metas" da referência),
 * solicitado especificamente pela cliente para a aba de Desafios.
 */
export function ChallengesFlagBookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* Mastro e bandeirinha */}
      <path d="M9.5 14V3.5" />
      <path d="M9.5 4.2c2.2-1 4.2 1 6.5 0v4.8c-2.3 1-4.3-1-6.5 0" />
      {/* Livro horizontal fechado */}
      <path d="M5.5 14h12.2a1.3 1.3 0 0 1 1.3 1.3v.4a1.3 1.3 0 0 1-1.3 1.3H5.5a1.5 1.5 0 0 1 0-3Z" />
      <path d="M5.5 17h12.2a1.3 1.3 0 0 1 1.3 1.3v.2a1.5 1.5 0 0 1-1.5 1.5H5.5a1.5 1.5 0 0 1 0-3Z" />
    </svg>
  );
}

/**
 * Ícone minimalista de estante de livros para a aba Estante.
 */
export function BookshelfIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="4" y="4" width="4" height="16" rx="1" />
      <rect x="10" y="5.5" width="4" height="14.5" rx="1" />
      <path d="m16 5 3.6 14.2a1 1 0 0 1-.7 1.2l-1.9.5a1 1 0 0 1-1.2-.7L14 13" />
    </svg>
  );
}
