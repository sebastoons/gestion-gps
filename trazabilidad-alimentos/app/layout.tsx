export const metadata = { title: 'Trazabilidad de alimentos' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui', margin: 12 }}>{children}</body>
    </html>
  );
}
