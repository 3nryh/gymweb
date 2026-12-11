/** Money is stored as integer minor units (kobo for NGN). */
export function formatMoney(minor: number, currency = "NGN"): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(minor / 100);
}
