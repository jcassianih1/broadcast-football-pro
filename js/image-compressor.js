export function compressImageToWebP(file, { maxW = 160, maxH = 160, maxBytes = 25000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Selecciona una imagen válida (PNG, JPG o WebP).'));
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      let w = Math.max(1, Math.round(img.width * ratio));
      let h = Math.max(1, Math.round(img.height * ratio));

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      let quality = 0.85;
      let dataUrl = '';

      for (let attempt = 0; attempt < 6; attempt++) {
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        dataUrl = canvas.toDataURL('image/webp', quality);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        if (approxBytes <= maxBytes) break;
        quality = Math.max(0.35, quality - 0.12);
        if (attempt >= 3) {
          w = Math.round(w * 0.8);
          h = Math.round(h * 0.8);
        }
      }

      const finalKB = (Math.round((dataUrl.length * 3) / 4) / 1024).toFixed(1);
      resolve({ dataUrl, sizeKB: finalKB });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = objUrl;
  });
}