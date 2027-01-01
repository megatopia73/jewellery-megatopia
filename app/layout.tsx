import "@fontsource/bodoni-moda/latin-400-italic.css";

import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/italiana/latin.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-700.css";
import "lenis/dist/lenis.css";
import "./style.css";
import "./megatopia.css";
export const metadata = {
  title: "Megatopia® — Fine Jewellery",
  description:
    "Sculptural fine jewellery. Explore the collection, inspect every facet and customise your piece.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
