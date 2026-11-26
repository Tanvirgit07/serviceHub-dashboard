/** Local seeded RNG so A3 data never depends on module import order. */
export function makeRng(seed: number) {
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  return {
    rnd,
    pick: <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)],
    between: (lo: number, hi: number) => Math.floor(lo + rnd() * (hi - lo + 1)),
  };
}

export const ADMIN_AGENTS = ["Tanvir Ahmed", "Nusrat Jahan", "Rakib Hasan", "Mehnaz Sultana", "Imtiaz Karim"];

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
