import { useState, useEffect, useRef, useCallback } from 'react';
import { galleryAPI } from '../services/api';
import { Upload, Trash2, X, Image, ChevronLeft, ChevronRight, Plus, Loader } from 'lucide-react';

const VALID_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 10 * 1024 * 1024;

function LightboxModal({ photo, photos, onClose, onDelete, onDeleteConfirm }) {
  const [currentIndex, setCurrentIndex] = useState(photos.findIndex(p => p.id === photo.id));

  const currentPhoto = photos[currentIndex];

  const goPrev = useCallback(() => {
    setCurrentIndex(prev => (prev > 0 ? prev - 1 : photos.length - 1));
  }, [photos.length]);

  const goNext = useCallback(() => {
    setCurrentIndex(prev => (prev < photos.length - 1 ? prev + 1 : 0));
  }, [photos.length]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, goPrev, goNext]);

  if (!currentPhoto) return null;

  return (
    <div className="modal-backdrop bg-black/90" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full z-10 transition-colors">
        <X size={28} />
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); goPrev(); }}
        className="absolute left-2 sm:left-4 text-white p-2 hover:bg-white/10 rounded-full z-10 transition-colors"
      >
        <ChevronLeft size={32} />
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); goNext(); }}
        className="absolute right-2 sm:right-4 text-white p-2 hover:bg-white/10 rounded-full z-10 transition-colors"
      >
        <ChevronRight size={32} />
      </button>

      <div className="max-w-4xl max-h-[85vh] mx-12 sm:mx-16 animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <img
          src={galleryAPI.getPhotoUrl(currentPhoto.file_path)}
          alt={currentPhoto.caption || 'Gallery photo'}
          className="max-h-[80vh] max-w-full object-contain mx-auto rounded-xl"
        />
        <div className="flex items-center justify-between mt-3 px-2">
          <div className="text-white min-w-0">
            {currentPhoto.caption && <p className="text-sm font-medium truncate">{currentPhoto.caption}</p>}
            <p className="text-xs text-white/50">{currentIndex + 1} / {photos.length} - {new Date(currentPhoto.created_at).toLocaleDateString()}</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onDeleteConfirm(currentPhoto.id); }}
            className="btn-danger text-xs flex-shrink-0"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-content max-w-sm animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="p-fluid-lg">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Photo</h3>
          <p className="text-sm text-slate-600">Are you sure you want to delete this photo? This action cannot be undone.</p>
        </div>
        <div className="flex gap-3 px-fluid-lg pb-fluid-lg">
          <button onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
          <button onClick={onConfirm} className="btn-danger flex-1">Delete</button>
        </div>
      </div>
    </div>
  );
}

export default function Gallery() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [total, setTotal] = useState(0);
  const fileInputRef = useRef(null);
  const [caption, setCaption] = useState('');

  useEffect(() => {
    fetchPhotos();
  }, []);

  const fetchPhotos = async () => {
    try {
      const res = await galleryAPI.getAll();
      setPhotos(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      setError('Failed to load gallery');
      console.error('Gallery fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError('');
    setMessage('');

    for (const file of files) {
      if (!VALID_TYPES.includes(file.type)) {
        setError(`Invalid file type for "${file.name}". Accepted: JPG, PNG, WEBP, GIF.`);
        return;
      }
      if (file.size > MAX_SIZE) {
        setError(`File "${file.name}" exceeds 10MB limit.`);
        return;
      }
    }

    setUploading(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('photo', file);
        if (caption.trim()) formData.append('caption', caption.trim());
        await galleryAPI.upload(formData);
      }
      setMessage(`${files.length} photo${files.length > 1 ? 's' : ''} uploaded successfully`);
      setCaption('');
      await fetchPhotos();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload photos');
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id) => {
    try {
      await galleryAPI.delete(id);
      setPhotos(prev => prev.filter(p => p.id !== id));
      setTotal(prev => prev - 1);
      setDeleteId(null);
      setLightboxPhoto(null);
      setMessage('Photo deleted successfully');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete photo');
      console.error('Delete error:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-fluid-lg">
      <div className="page-header">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-fluid-md">
          <div className="animate-fadeInUp">
            <h1 className="page-title">Photo Gallery</h1>
            <p className="page-subtitle">{total} photo{total !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-fluid-sm animate-fadeInUp stagger-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-primary"
            >
              {uploading ? (
                <>
                  <Loader size={16} className="animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Upload size={16} /> Upload Photos
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {(message || error) && (
        <div className={`p-3 rounded-xl flex items-center justify-between text-sm font-medium animate-fadeInDown ${error ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
          <span>{error || message}</span>
          <button onClick={() => { setMessage(''); setError(''); }} className="p-1 hover:bg-black/5 rounded-lg transition-colors">
            <X size={14} />
          </button>
        </div>
      )}

      {photos.length === 0 ? (
        <div className="card text-center py-16 animate-fadeInUp">
          <div className="w-20 h-20 mx-auto bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <Image size={36} className="text-slate-300" />
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">No photos yet</h3>
          <p className="text-sm text-slate-400 mb-6">Upload your first photo to get started</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary inline-flex"
          >
            <Plus size={16} /> Add Photos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-fluid-md">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className={`group relative aspect-square rounded-xl overflow-hidden bg-slate-100 cursor-pointer shadow-sm hover:shadow-lg transition-all duration-300 hover-lift animate-fadeInUp stagger-${Math.min(idx % 6 + 1, 6)}`}
              onClick={() => setLightboxPhoto(photo)}
            >
              <img
                src={galleryAPI.getPhotoUrl(photo.file_path)}
                alt={photo.caption || 'Gallery photo'}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-white text-xs truncate flex-1 mr-2 font-medium">{photo.caption || new Date(photo.created_at).toLocaleDateString()}</p>
                    <button
                      onClick={(e) => { e.stopPropagation(); setDeleteId(photo.id); }}
                      className="p-1.5 bg-red-500/90 hover:bg-red-600 rounded-lg text-white flex-shrink-0 transition-colors"
                      title="Delete photo"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {lightboxPhoto && (
        <LightboxModal
          photo={lightboxPhoto}
          photos={photos}
          onClose={() => setLightboxPhoto(null)}
          onDelete={(id) => handleDelete(id)}
          onDeleteConfirm={(id) => setDeleteId(id)}
        />
      )}

      {deleteId && (
        <DeleteConfirmModal
          onConfirm={() => handleDelete(deleteId)}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
