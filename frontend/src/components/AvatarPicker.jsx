import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { staffAPI } from '../services/api';

export default function AvatarPicker({ currentAvatar, onSelect, onCancel }) {
  const [avatars, setAvatars] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAvatars();
  }, []);

  const fetchAvatars = async () => {
    try {
      const res = await staffAPI.getAvatars();
      setAvatars(res.data.data);
    } catch (err) {
      console.error('Failed to load avatars:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Choose Avatar</h3>
          <button onClick={onCancel} className="p-1 hover:bg-gray-100 rounded-lg">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-3">
                {avatars.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => onSelect(avatar.id)}
                    className={`relative flex items-center justify-center p-1 rounded-xl border-2 transition-all hover:scale-105 ${
                      currentAvatar === avatar.id
                        ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img
                      src={staffAPI.getAvatarUrl(avatar.filename)}
                      alt={avatar.id}
                      className="w-16 h-16 rounded-full"
                    />
                    {currentAvatar === avatar.id && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                        <Check size={12} className="text-white" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 text-center mt-4">
                Select a default avatar. Your uploaded photo will be removed.
              </p>
            </>
          )}
        </div>
        <div className="px-5 pb-5">
          <button
            onClick={onCancel}
            className="w-full px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
