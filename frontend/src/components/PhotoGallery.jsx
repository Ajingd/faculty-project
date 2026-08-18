import { useState } from 'react';
import { Check, Trash2, Star } from 'lucide-react';
import { staffAPI } from '../services/api';

export default function PhotoGallery({ photos, activePhotoId, onSelect, onDelete }) {
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async (photo) => {
    if (!confirm('Delete this photo?')) return;
    setDeleting(photo.id);
    try {
      await staffAPI.deleteProfilePhoto(photo.id);
      onDelete(photo.id);
    } catch (err) {
      console.error('Failed to delete photo:', err);
    } finally {
      setDeleting(null);
    }
  };

  if (!photos || photos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-gray-500">Your Photos ({photos.length}/5)</h3>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className={`relative group rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
              photo.is_active
                ? 'border-primary-500 ring-2 ring-primary-200'
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => onSelect(photo.id)}
          >
            <img
              src={staffAPI.getProfilePhotoUrl(photo.file_name)}
              alt="Profile"
              className="w-full aspect-square object-cover"
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                {!photo.is_active && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onSelect(photo.id); }}
                    className="p-1.5 bg-white rounded-full shadow hover:bg-primary-50"
                    title="Set as active"
                  >
                    <Star size={14} className="text-primary-600" />
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(photo); }}
                  disabled={deleting === photo.id}
                  className="p-1.5 bg-white rounded-full shadow hover:bg-red-50"
                  title="Delete"
                >
                  {deleting === photo.id ? (
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-red-500 border-t-transparent" />
                  ) : (
                    <Trash2 size={14} className="text-red-500" />
                  )}
                </button>
              </div>
            </div>
            {photo.is_active && (
              <div className="absolute top-1 right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                <Check size={12} className="text-white" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
