export async function showAdsgramAd(blockId) {
  if (!blockId) throw new Error("Quảng cáo chưa được cấu hình.");
  const adsgram = typeof window !== "undefined" ? window.Adsgram : null;
  if (!adsgram?.init) throw new Error("Quảng cáo chưa sẵn sàng. Vui lòng thử lại.");

  try {
    const controller = adsgram.init({ blockId });
    const result = await controller.show();
    if (result?.done === false) throw new Error("Bạn chưa xem hết quảng cáo.");
    return result;
  } catch (error) {
    throw new Error(error?.message || "Không thể phát quảng cáo.");
  }
}
