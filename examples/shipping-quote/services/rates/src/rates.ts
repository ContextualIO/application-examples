export const calculateRate = (postalCode: string, baseCents: number) => {
  const zone = postalCode.startsWith("55") ? "local" : "national";
  return {
    zone,
    perParcelCents: baseCents + (zone === "local" ? 0 : 250),
    currency: "USD",
  };
};
