import "./style.css";
export const metadata = {
  title: "Twiggy Genie • Your food concierge",
  description: "Discover food and order with Genie.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" as="image" href="/food.png" />
      </head>
      <body>{children}</body>
    </html>
  );
}
