import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lumi — Diário de Leitura",
    short_name: "Lumi",
    description:
      "Sua estante pessoal, avaliações de livros, estatísticas anuais e desafios do clube do livro.",
    start_url: "/estante",
    display: "standalone",
    background_color: "#060608",
    theme_color: "#060608",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
