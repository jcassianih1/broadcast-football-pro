export function compressImageToWebP(file, { maxW = 160, maxH = 160, maxBytes = 25000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Selecciona una imagen válida (PNG, JPG o WebP).'));
    }
    if (file.size > 12 * 1024 * 1024) {
      return reject(new Error('La imagen supera los 12 MB. Elige un archivo más liviano.'));
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Tu navegador no soporta procesamiento gráfico Canvas.'));
      }

      const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      let w = Math.max(1, Math.round(img.width * ratio));
      let h = Math.max(1, Math.round(img.height * ratio));
      let quality = 0.85;
      let dataUrl = '';
      let approxBytes = Infinity;

      for (let attempt = 0; attempt < 7; attempt++) {
        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        dataUrl = canvas.toDataURL('image/webp', quality);
        approxBytes = Math.round((dataUrl.length * 3) / 4);
        if (approxBytes <= maxBytes) break;
        quality = Math.max(0.32, quality - 0.12);
        w = Math.max(32, Math.round(w * 0.82));
        h = Math.max(32, Math.round(h * 0.82));
      }

      if (approxBytes > maxBytes) {
        return reject(new Error(`No se pudo reducir por debajo de ${Math.round(maxBytes / 1024)} KB. Usa un logo más simple.`));
      }

      resolve({ dataUrl, sizeKB: (approxBytes / 1024).toFixed(1) });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    };

    img.src = objUrl;
  });
}
