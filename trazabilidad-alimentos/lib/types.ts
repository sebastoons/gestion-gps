export type Dates = { harvest: string | null; production: string | null; packaging: string | null; expiry: string | null };

export type ParsedCode = {
  raw: string;
  gtin: string | null; // GTIN-14
  lot: string | null;
  dates: Dates;
  url: string | null;
};

export type Company = { name: string; address: string | null; comuna: string | null; region: string | null; resolucion_sanitaria: string | null };

export type ScanView = {
  product: { barcode: string; name: string | null; brand: string | null; image_url: string | null; country_of_origin: string | null } | null;
  manufacturer: Company | null;
  importer: Company | null;
  distributor: Company | null;
  unit: { // datos del envase que se está escaneando
    lot: string | null; dates: Dates;
    origin_address: string | null; origin_comuna: string | null; origin_region: string | null;
    resolucion_sanitaria: string | null; source_url: string | null; extra_info: string[];
  };
  history: { lot: string | null; production_date: string | null; expiry_date: string | null; origin_comuna: string | null; created_at: string }[];
};
