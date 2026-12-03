type Rate = { zone: string; perParcelCents: number; currency: string };

export const fetchRate = async (origin: string, postalCode: string): Promise<Rate> => {
  const url = new URL("/v1/rates", origin);
  url.searchParams.set("postalCode", postalCode);
  const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
  if (!response.ok) throw new Error(`Rates returned HTTP ${response.status}`);

  const rate = await response.json() as Rate;
  if (!Number.isSafeInteger(rate.perParcelCents)) throw new Error("Invalid rate");
  return rate;
};
