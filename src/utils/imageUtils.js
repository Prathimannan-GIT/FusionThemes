/**
 * Utilities for client-side image reading, optimization, and compression
 * Converts uploaded user image files to high-performance Base64 Data URLs
 * with smart canvas-based proportional resizing to prevent localStorage quota overflows.
 */

export const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * Optimizes an uploaded image file:
 * - If SVG: returns data URL directly
 * - If Bitmap (JPEG, PNG, WebP, etc.): resizes proportionally to max dimensions (default 1280x800)
 *   and compresses to web-optimized data URL.
 */
export const processUploadedImage = (file, maxDimension = 1280, quality = 0.85) => {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided'));
    }

    if (!file.type.startsWith('image/')) {
      return reject(new Error('Selected file is not an image'));
    }

    const fileName = file.name;
    const originalSize = file.size;

    // Direct read for SVG
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          dataUrl: reader.result,
          fileName,
          originalSize,
          optimizedSize: originalSize,
          mimeType: file.type,
          isVector: true
        });
      };
      reader.onerror = () => reject(new Error('Failed to read SVG file'));
      reader.readAsDataURL(file);
      return;
    }

    // Bitmap processing via HTML5 Canvas
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate proportional scale
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Better downsampling quality
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP first for optimal compression, fallback to JPEG
        let dataUrl;
        try {
          dataUrl = canvas.toDataURL('image/webp', quality);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
        } catch {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        // Approximate base64 byte size
        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const optimizedSize = Math.round((base64Length * 3) / 4);

        resolve({
          dataUrl,
          fileName,
          originalSize,
          optimizedSize,
          mimeType: dataUrl.split(';')[0].replace('data:', ''),
          width,
          height,
          isVector: false
        });
      };

      img.onerror = () => reject(new Error('Failed to load image into memory'));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error('Failed to read file from disk'));
    reader.readAsDataURL(file);
  });
};
