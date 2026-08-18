import { useState, useEffect, useCallback, useRef } from 'react';
import { X, Save, RotateCcw, RotateCw, FlipHorizontal, FlipVertical, Sun, Contrast, Droplets, Palette } from 'lucide-react';

const FILTERS = [
  { id: 'none', label: 'None', css: '' },
  { id: 'grayscale', label: 'B&W', css: 'grayscale(100%)' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(80%)' },
  { id: 'warm', label: 'Warm', css: 'sepia(30%) saturate(140%) brightness(105%)' },
  { id: 'cool', label: 'Cool', css: 'saturate(80%) hue-rotate(15deg) brightness(105%)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(40%) contrast(90%) brightness(110%) saturate(70%)' },
  { id: 'dramatic', label: 'Drama', css: 'contrast(140%) saturate(60%) brightness(90%)' },
  { id: 'bright', label: 'Bright', css: 'brightness(130%) saturate(120%)' },
];

const FRAMES = [
  { id: 'none', label: 'None' },
  { id: 'circle-border', label: 'Circle' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'square', label: 'Square' },
];

const BORDER_COLORS = ['#4F46E5', '#059669', '#DC2626', '#D97706', '#7C3AED', '#0891B2', '#DB2777', '#000000', '#FFFFFF'];

export default function PhotoEditorModal({ preview, onConfirm, onCancel, uploading }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [activeFilter, setActiveFilter] = useState('none');
  const [activeFrame, setActiveFrame] = useState('circle-border');
  const [borderColor, setBorderColor] = useState('#4F46E5');
  const [borderWidth, setBorderWidth] = useState(4);
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imgNatural, setImgNatural] = useState({ w: 0, h: 0 });
  const [activeTab, setActiveTab] = useState('adjust');
  const cropRef = useRef(null);

  const handleImgLoad = (e) => {
    setImgNatural({ w: e.target.naturalWidth, h: e.target.naturalHeight });
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - dragPos.x, y: e.clientY - dragPos.y });
  };

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    setDragPos({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({ x: touch.clientX - dragPos.x, y: touch.clientY - dragPos.y });
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches[0];
    setDragPos({ x: touch.clientX - dragStart.x, y: touch.clientY - dragStart.y });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const getFilterCSS = () => {
    const filter = FILTERS.find(f => f.id === activeFilter);
    const filterStr = filter && filter.css ? filter.css : '';
    const adjustStr = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
    return [filterStr, adjustStr].filter(Boolean).join(' ');
  };

  const getFrameStyle = () => {
    switch (activeFrame) {
      case 'circle-border':
        return {
          borderRadius: '50%',
          border: `${borderWidth}px solid ${borderColor}`,
        };
      case 'rounded':
        return {
          borderRadius: '16px',
          border: `${borderWidth}px solid ${borderColor}`,
        };
      case 'square':
        return {
          borderRadius: '0',
          border: `${borderWidth}px solid ${borderColor}`,
        };
      default:
        return {
          borderRadius: '50%',
          border: 'none',
        };
    }
  };

  const cropImage = () => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const img = new window.Image();
      img.onload = () => {
        const container = cropRef.current;
        if (!container) { resolve(null); return; }

        const containerRect = container.getBoundingClientRect();
        const displaySize = containerRect.width;
        const scale = size / displaySize;

        const imgDisplayW = imgNatural.w * zoom;
        const imgDisplayH = imgNatural.h * zoom;

        const offsetX = (displaySize - imgDisplayW) / 2 + dragPos.x;
        const offsetY = (displaySize - imgDisplayH) / 2 + dragPos.y;

        ctx.save();

        if (activeFrame === 'circle-border') {
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.clip();
        } else if (activeFrame === 'rounded') {
          const r = 32;
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.lineTo(size - r, 0);
          ctx.quadraticCurveTo(size, 0, size, r);
          ctx.lineTo(size, size - r);
          ctx.quadraticCurveTo(size, size, size - r, size);
          ctx.lineTo(r, size);
          ctx.quadraticCurveTo(0, size, 0, size - r);
          ctx.lineTo(0, r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.closePath();
          ctx.clip();
        } else if (activeFrame === 'square') {
          ctx.beginPath();
          ctx.rect(0, 0, size, size);
          ctx.clip();
        }

        ctx.filter = getFilterCSS();

        ctx.translate(size / 2, size / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.translate(-size / 2, -size / 2);

        ctx.drawImage(img, offsetX * scale, offsetY * scale, imgDisplayW * scale, imgDisplayH * scale);

        ctx.restore();

        if (activeFrame !== 'none') {
          const bWidth = borderWidth * scale;
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = bWidth;
          if (activeFrame === 'circle-border') {
            ctx.beginPath();
            ctx.arc(size / 2, size / 2, size / 2 - bWidth / 2, 0, Math.PI * 2);
            ctx.stroke();
          } else if (activeFrame === 'rounded') {
            const r = 32 * scale;
            ctx.beginPath();
            ctx.moveTo(r + bWidth / 2, bWidth / 2);
            ctx.lineTo(size - r - bWidth / 2, bWidth / 2);
            ctx.quadraticCurveTo(size - bWidth / 2, bWidth / 2, size - bWidth / 2, r + bWidth / 2);
            ctx.lineTo(size - bWidth / 2, size - r - bWidth / 2);
            ctx.quadraticCurveTo(size - bWidth / 2, size - bWidth / 2, size - r - bWidth / 2, size - bWidth / 2);
            ctx.lineTo(r + bWidth / 2, size - bWidth / 2);
            ctx.quadraticCurveTo(bWidth / 2, size - bWidth / 2, bWidth / 2, size - r - bWidth / 2);
            ctx.lineTo(bWidth / 2, r + bWidth / 2);
            ctx.quadraticCurveTo(bWidth / 2, bWidth / 2, r + bWidth / 2, bWidth / 2);
            ctx.closePath();
            ctx.stroke();
          }
        }

        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.92);
      };
      img.src = preview;
    });
  };

  const handleSave = async () => {
    const blob = await cropImage();
    if (blob) {
      const settings = {
        filter: activeFilter,
        brightness,
        contrast,
        saturate,
        rotation,
        flipH,
        flipV,
        frame: activeFrame,
        borderColor,
        borderWidth,
      };
      onConfirm(blob, settings);
    }
  };

  const resetAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setActiveFilter('none');
    setActiveFrame('circle-border');
    setBorderColor('#4F46E5');
    setBorderWidth(4);
    setZoom(1);
    setDragPos({ x: 0, y: 0 });
  };

  const tabs = [
    { id: 'adjust', label: 'Adjust', icon: Sun },
    { id: 'filter', label: 'Filters', icon: Palette },
    { id: 'frame', label: 'Frame', icon: Droplets },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="text-lg font-semibold text-gray-900">Edit Photo</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={resetAdjustments}
              className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"
              title="Reset all"
            >
              <RotateCcw size={18} />
            </button>
            <button onClick={onCancel} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          <div className="flex justify-center mb-4">
            <div
              ref={cropRef}
              className="relative w-44 h-44 sm:w-52 sm:h-52 overflow-hidden bg-gray-100 shadow-lg"
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{
                cursor: isDragging ? 'grabbing' : 'grab',
                ...getFrameStyle(),
              }}
            >
              {preview && (
                <img
                  src={preview}
                  alt="Preview"
                  onLoad={handleImgLoad}
                  className="absolute top-1/2 left-1/2 pointer-events-none select-none"
                  draggable={false}
                  style={{
                    transform: `translate(calc(-50% + ${dragPos.x}px), calc(-50% + ${dragPos.y}px)) scale(${zoom}) rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                    filter: getFilterCSS(),
                    maxWidth: 'none',
                    width: imgNatural.w || 'auto',
                    height: imgNatural.h || 'auto',
                  }}
                />
              )}
            </div>
          </div>

          <div className="flex border-b border-gray-200 mb-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'adjust' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Zoom</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">0.5x</span>
                  <input
                    type="range" min="0.5" max="3" step="0.05" value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                  <span className="text-xs text-gray-400">3x</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Brightness</label>
                <div className="flex items-center gap-2">
                  <Sun size={14} className="text-gray-400" />
                  <input
                    type="range" min="20" max="200" step="1" value={brightness}
                    onChange={(e) => setBrightness(parseInt(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                  <span className="text-xs text-gray-400 w-8 text-right">{brightness}%</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Contrast</label>
                <div className="flex items-center gap-2">
                  <Contrast size={14} className="text-gray-400" />
                  <input
                    type="range" min="20" max="200" step="1" value={contrast}
                    onChange={(e) => setContrast(parseInt(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                  <span className="text-xs text-gray-400 w-8 text-right">{contrast}%</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Saturation</label>
                <div className="flex items-center gap-2">
                  <Droplets size={14} className="text-gray-400" />
                  <input
                    type="range" min="0" max="200" step="1" value={saturate}
                    onChange={(e) => setSaturate(parseInt(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  />
                  <span className="text-xs text-gray-400 w-8 text-right">{saturate}%</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-2 block">Rotate & Flip</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setRotation((r) => (r - 90) % 360)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <RotateCcw size={14} /> -90°
                  </button>
                  <button
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <RotateCw size={14} /> +90°
                  </button>
                  <button
                    onClick={() => setFlipH((f) => !f)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-sm rounded-lg transition-colors ${
                      flipH ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    <FlipHorizontal size={14} /> Flip
                  </button>
                  <button
                    onClick={() => setFlipV((f) => !f)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-sm rounded-lg transition-colors ${
                      flipV ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    <FlipVertical size={14} /> Flip
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'filter' && (
            <div className="grid grid-cols-4 gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                    activeFilter === f.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-200 to-amber-600 overflow-hidden"
                    style={{ filter: f.css || undefined }}
                  />
                  <span className="text-xs font-medium text-gray-700">{f.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'frame' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-2 block">Shape</label>
                <div className="grid grid-cols-4 gap-2">
                  {FRAMES.map((fr) => (
                    <button
                      key={fr.id}
                      onClick={() => setActiveFrame(fr.id)}
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border-2 transition-all ${
                        activeFrame === fr.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className="w-10 h-10 bg-primary-400"
                        style={{
                          borderRadius: fr.id === 'circle-border' || fr.id === 'none' ? '50%' : fr.id === 'rounded' ? '8px' : '0',
                          border: fr.id !== 'none' ? `3px solid ${borderColor}` : 'none',
                        }}
                      />
                      <span className="text-xs font-medium text-gray-700">{fr.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {activeFrame !== 'none' && (
                <>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-2 block">Border Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {BORDER_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setBorderColor(c)}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${
                            borderColor === c ? 'border-primary-500 scale-110' : 'border-gray-200'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">Border Width</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range" min="1" max="12" step="1" value={borderWidth}
                        onChange={(e) => setBorderWidth(parseInt(e.target.value))}
                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                      />
                      <span className="text-xs text-gray-400 w-6 text-right">{borderWidth}px</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 px-5 pb-5 flex-shrink-0">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={uploading || !imgNatural.w}
            className="flex-1 btn-primary flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} /> Save Photo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
