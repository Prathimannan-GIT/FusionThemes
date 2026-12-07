import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X, Check, RefreshCw, Link as LinkIcon, FileCheck } from 'lucide-react';
import { processUploadedImage, formatFileSize } from '../utils/imageUtils';

const DEFAULT_PRESETS = [
  { label: 'SaaS / AI App', url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80' },
  { label: 'Business / Finance', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80' },
  { label: 'Portfolio / Creative', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=800&q=80' },
  { label: 'eCommerce Store', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80' },
  { label: 'Tech & Dashboard', url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80' }
];

const ImageUploadField = ({
  value,
  onChange,
  label = 'Template Card & Preview Image *',
  helperText = 'Upload a high-quality screenshot or mock-up of your template.',
  required = true
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fileMeta, setFileMeta] = useState(null);
  const [activeMode, setActiveMode] = useState('upload'); // 'upload' | 'url'
  const fileInputRef = useRef(null);

  const handleFileChange = async (file) => {
    if (!file) return;
    setErrorMessage('');
    setIsProcessing(true);

    try {
      const result = await processUploadedImage(file, 1280, 0.85);
      setFileMeta({
        name: result.fileName,
        originalSize: result.originalSize,
        optimizedSize: result.optimizedSize,
        width: result.width,
        height: result.height
      });
      onChange(result.dataUrl);
    } catch (err) {
      console.error('Image processing failed:', err);
      setErrorMessage(err.message || 'Failed to process image. Please try another file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileChange(file);
    }
    // Reset file input so user can pick the same file again if desired
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileChange(file);
    } else if (file) {
      setErrorMessage('Please drop an image file (PNG, JPG, WebP, SVG).');
    }
  };

  const handleClearImage = () => {
    onChange('');
    setFileMeta(null);
    setErrorMessage('');
  };

  const isDataUrl = value && value.startsWith('data:image/');

  return (
    <div className="space-y-2">
      {/* Label and Mode Switcher */}
      <div className="flex items-center justify-between">
        <label className="block font-bold text-gray-700 dark:text-gray-300 text-xs">
          {label}
        </label>
        <div className="flex items-center gap-1 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveMode('upload')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              activeMode === 'upload'
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <Upload className="w-3 h-3" />
            <span>Upload File</span>
          </button>
          <span className="text-gray-300 dark:text-gray-700">•</span>
          <button
            type="button"
            onClick={() => setActiveMode('url')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              activeMode === 'url'
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <LinkIcon className="w-3 h-3" />
            <span>Image Link</span>
          </button>
        </div>
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage('')} className="p-1 hover:text-rose-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* ==================== 1. UPLOAD FILE MODE ==================== */}
      {activeMode === 'upload' && (
        <div>
          {value ? (
            /* Image Preview Card */
            <div className="relative p-3 bg-gray-50 dark:bg-navy-950 border border-purple-200 dark:border-purple-800 rounded-2xl group transition-all">
              <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
                {/* Thumbnail */}
                <div className="relative w-full sm:w-36 h-28 sm:h-24 rounded-xl overflow-hidden bg-gray-900 border border-gray-200 dark:border-gray-800 shrink-0">
                  <img
                    src={value}
                    alt="Template preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[9px] font-bold text-white uppercase tracking-wider flex items-center gap-1">
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                    <span>Loaded</span>
                  </div>
                </div>

                {/* Details & Actions */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                      {fileMeta?.name || (isDataUrl ? 'Uploaded Image File' : 'External Image')}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
                      Ready
                    </span>
                  </div>

                  {fileMeta && (
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Size: <strong className="text-gray-700 dark:text-gray-300">{formatFileSize(fileMeta.optimizedSize)}</strong>
                      {fileMeta.originalSize > fileMeta.optimizedSize && (
                        <span className="text-emerald-600 ml-1">
                          (Saved {Math.round((1 - fileMeta.optimizedSize / fileMeta.originalSize) * 100)}%)
                        </span>
                      )}
                      {fileMeta.width && fileMeta.height && (
                        <span> • {fileMeta.width}×{fileMeta.height}px</span>
                      )}
                    </p>
                  )}

                  {!fileMeta && isDataUrl && (
                    <p className="text-[11px] text-emerald-600 font-medium">
                      Direct device upload saved as high-performance data image.
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Change Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Drag and Drop Zone */
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center space-y-2.5 ${
                isDragging
                  ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-950/40 scale-[1.01]'
                  : 'border-gray-300 dark:border-gray-700 hover:border-purple-400 bg-gray-50/60 dark:bg-navy-950/60 hover:bg-purple-50/20'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shadow-xs">
                {isProcessing ? (
                  <RefreshCw className="w-6 h-6 animate-spin text-purple-600" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>

              <div>
                <p className="text-xs font-bold text-gray-900 dark:text-white">
                  {isProcessing ? 'Processing & Optimizing Image...' : 'Click to upload image or drag & drop'}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  PNG, JPG, WebP, or SVG from your computer (auto-optimized)
                </p>
              </div>

              <button
                type="button"
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] rounded-xl shadow-xs transition"
              >
                Browse Files
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== 2. LINK / URL MODE ==================== */}
      {activeMode === 'url' && (
        <div className="space-y-2">
          <div className="relative">
            <LinkIcon className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
            <input
              type="url"
              value={isDataUrl ? '' : value}
              onChange={(e) => {
                setFileMeta(null);
                onChange(e.target.value);
              }}
              placeholder="https://images.unsplash.com/photo-..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-navy-950 border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-medium focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>

          {/* Quick preset selector */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-[10px] text-gray-400 font-bold self-center">Or sample presets:</span>
            {DEFAULT_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setFileMeta(null);
                  onChange(preset.url);
                }}
                className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-navy-800 text-[10px] text-gray-700 dark:text-gray-300 font-semibold hover:bg-purple-100 hover:text-purple-700 transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Preview of URL image if provided */}
          {value && !isDataUrl && (
            <div className="mt-2 relative w-full h-24 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-900">
              <img src={value} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      )}

      <p className="text-[10px] text-gray-400">{helperText}</p>
    </div>
  );
};

export default ImageUploadField;
