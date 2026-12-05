// Monetary values are stored as minor units (paisa). Convert to taka.
export function formatBDT(minor: number): string {
  const taka = minor / 100;
  return '৳' + taka.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function formatBDTBn(minor: number): string {
  const taka = minor / 100;
  const en2bn: Record<string, string> = { '0':'০','1':'১','2':'২','3':'৩','4':'৪','5':'৫','6':'৬','7':'৭','8':'৮','9':'৯' };
  const str = Math.round(taka).toLocaleString('en-IN');
  return '৳' + str.replace(/\d/g, d => en2bn[d] ?? d);
}
