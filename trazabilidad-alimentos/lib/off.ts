export async function fetchOpenFoodFacts(gtin14: string) {
  const code = gtin14.replace(/^0/, ''); // OFF indexa en EAN-13
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name_es,product_name,brands,image_url,origins`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'TrazabilidadAlimentos/0.1' }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const { product: p } = await res.json();
    if (!p) return null;
    return {
      name: (p.product_name_es || p.product_name || null) as string | null,
      brand: (p.brands || null) as string | null,
      image_url: (p.image_url || null) as string | null,
      country_of_origin: (p.origins || null) as string | null,
    };
  } catch {
    return null; // sin OFF igual se puede leer el rotulado
  }
}
