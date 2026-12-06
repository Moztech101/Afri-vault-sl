// Storage fee: NLe per kg per month. Change it in Render with STORAGE_FEE_PER_KG_PER_MONTH.
// (The old rate was Le 100 = NLe 0.10.)
export const feeRate = (): number => {
  const v = Number(process.env.STORAGE_FEE_PER_KG_PER_MONTH);
  return v > 0 ? v : 0.1;
};
