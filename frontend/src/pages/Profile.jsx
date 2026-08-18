import { useState, useEffect, useCallback, useRef, memo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { staffAPI } from '../services/api';
import { User, Mail, Phone, Calendar, BookOpen, Briefcase, Building, Save, Edit2, Camera, Trash2, GalleryHorizontalEnd, ImagePlus, Smile } from 'lucide-react';
import PhotoEditorModal from '../components/PhotoEditorModal';
import AvatarPicker from '../components/AvatarPicker';
import PhotoGallery from '../components/PhotoGallery';

const VALID_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;

const InfoField = memo(function InfoField({ icon: Icon, label, value, field, type = 'text', editing, onChange, disabled }) {
  return (
    <div className="animate-fadeInUp">
      <label className="block font-medium text-slate-500 mb-1" style={{ fontSize: 'var(--text-xs)' }}>{label}</label>
      {editing ? (
        <input
          type={type}
          value={value ?? ''}
          onChange={(e) => onChange(field, e.target.value)}
          disabled={disabled}
          className={`input-field ${disabled ? 'bg-slate-50 cursor-not-allowed' : ''}`}
        />
      ) : (
        <div className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-slate-50/60">
          <Icon size={16} className="text-slate-400 flex-shrink-0" />
          <span className="text-slate-800 font-medium" style={{ fontSize: 'var(--text-sm)' }}>{value || 'N/A'}</span>
        </div>
      )}
    </div>
  );
});

function RemoveConfirmModal({ onConfirm, onCancel, removing }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-content max-w-sm p-0" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
            <Trash2 size={24} className="text-red-500" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 text-center mb-2">Remove Profile Photo</h3>
          <p className="text-sm text-slate-500 text-center">Are you sure you want to remove your profile photo? You will revert to the default avatar.</p>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={removing}
            className="btn-danger flex-1"
          >
            {removing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                Removing...
              </>
            ) : (
              <>
                <Trash2 size={16} /> Remove
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(null);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await staffAPI.getProfile();
      const data = response.data.data;
      setProfile(data);
      setFormData(data);
      setPhotos(data.photos || []);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      setMessage('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleSave = async () => {
    if (!formData.full_name?.trim()) {
      setMessage('Full name is required');
      return;
    }
    if (!formData.email?.trim()) {
      setMessage('Email is required');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      await staffAPI.updateProfile(formData);
      setProfile(formData);
      await updateUser();
      setEditing(false);
      setMessage('Profile updated successfully');
    } catch (error) {
      setMessage(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(profile);
    setEditing(false);
    setMessage('');
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setMessage('');

    if (!VALID_TYPES.includes(file.type)) {
      setPhotoError('Invalid file type. Accepted: JPG, PNG, WEBP.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setPhotoError('File size exceeds 5MB limit.');
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);
    e.target.value = '';
  };

  const handleUploadConfirm = async (blob, filterSettings) => {
    setUploading(true);
    setPhotoError('');
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('photo', blob, 'profile.jpg');
      if (filterSettings) {
        formDataUpload.append('filter_settings', JSON.stringify(filterSettings));
      }
      const res = await staffAPI.uploadProfilePhotoNew(formDataUpload);
      const newPhoto = res.data.data;

      setPhotos((prev) => {
        const updated = prev.map((p) => ({ ...p, is_active: false }));
        return [newPhoto, ...updated];
      });

      setProfile((prev) => ({ ...prev, profile_photo: newPhoto.file_name, profile_avatar: null }));
      setFormData((prev) => ({ ...prev, profile_photo: newPhoto.file_name, profile_avatar: null }));
      await updateUser();
      setPreview(null);
      setMessage('Profile photo uploaded successfully');
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to upload photo';
      setPhotoError(errMsg);
    } finally {
      setUploading(false);
    }
  };

  const handleSelectPhoto = async (photoId) => {
    try {
      await staffAPI.setActivePhoto(photoId);
      setPhotos((prev) => prev.map((p) => ({ ...p, is_active: p.id === photoId })));
      const selectedPhoto = photos.find((p) => p.id === photoId);
      if (selectedPhoto) {
        setProfile((prev) => ({ ...prev, profile_photo: selectedPhoto.file_name, profile_avatar: null }));
        setFormData((prev) => ({ ...prev, profile_photo: selectedPhoto.file_name, profile_avatar: null }));
        await updateUser();
      }
      setMessage('Active photo updated');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to update active photo');
    }
  };

  const handleDeletePhoto = (photoId) => {
    setPhotos((prev) => {
      const updated = prev.filter((p) => p.id !== photoId);
      const deletedPhoto = photos.find((p) => p.id === photoId);
      if (deletedPhoto?.is_active && updated.length > 0) {
        updated[0] = { ...updated[0], is_active: true };
        setProfile((p) => ({ ...p, profile_photo: updated[0].file_name }));
        setFormData((p) => ({ ...p, profile_photo: updated[0].file_name }));
      } else if (updated.length === 0) {
        setProfile((p) => ({ ...p, profile_photo: null }));
        setFormData((p) => ({ ...p, profile_photo: null }));
      }
      return updated;
    });
    updateUser();
    setMessage('Photo deleted');
  };

  const handleSelectAvatar = async (avatarId) => {
    try {
      await staffAPI.setAvatar(avatarId);
      setProfile((prev) => ({ ...prev, profile_avatar: avatarId, profile_photo: null }));
      setFormData((prev) => ({ ...prev, profile_avatar: avatarId, profile_photo: null }));
      setPhotos((prev) => prev.map((p) => ({ ...p, is_active: false })));
      await updateUser();
      setShowAvatarPicker(false);
      setMessage('Avatar selected');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to select avatar');
    }
  };

  const handleRemoveConfirm = async () => {
    setRemoving(true);
    setPhotoError('');
    try {
      await staffAPI.removeProfilePhoto();
      setProfile((prev) => ({ ...prev, profile_photo: null }));
      setFormData((prev) => ({ ...prev, profile_photo: null }));
      setPhotos((prev) => prev.map((p) => ({ ...p, is_active: false })));
      await updateUser();
      setShowRemoveConfirm(false);
      setMessage('Profile photo removed');
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to remove photo';
      setPhotoError(errMsg);
    } finally {
      setRemoving(false);
    }
  };

  const getAvatarDisplay = () => {
    if (profile?.profile_photo) {
      return (
        <img
          src={staffAPI.getProfilePhotoUrl(profile.profile_photo)}
          alt={profile.full_name}
          className="w-full h-full rounded-full object-cover"
        />
      );
    }
    if (profile?.profile_avatar) {
      return (
        <img
          src={staffAPI.getAvatarUrl(`${profile.profile_avatar}.svg`)}
          alt={profile.full_name}
          className="w-full h-full rounded-full"
        />
      );
    }
    return (
      <div className="w-full h-full bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center">
        <span className="text-4xl font-bold text-primary-600">
          {profile.full_name?.charAt(0) || 'U'}
        </span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: '50vh' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="page-header animate-fadeInUp">
        <h1 className="page-title">Profile</h1>
        <div className="card text-center" style={{ padding: 'var(--space-2xl)' }}>
          <p className="text-slate-500 mb-4">Failed to load profile. Please try again.</p>
          <button onClick={fetchProfile} className="btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }} className="space-y-6">
      {/* Alerts */}
      {message && (
        <div
          className={`animate-fadeInUp rounded-2xl flex items-center gap-3 px-5 py-4 ${
            message.includes('Failed') || message.includes('required')
              ? 'bg-red-50 text-red-700 border border-red-100'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
          }`}
          style={{ fontSize: 'var(--text-sm)' }}
        >
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${message.includes('Failed') || message.includes('required') ? 'bg-red-400' : 'bg-emerald-400'}`} />
          {message}
        </div>
      )}

      {photoError && (
        <div className="animate-fadeInUp rounded-2xl flex items-center gap-3 bg-red-50 text-red-700 border border-red-100 px-5 py-4" style={{ fontSize: 'var(--text-sm)' }}>
          <div className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
          {photoError}
        </div>
      )}

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Sidebar */}
        <div className="card animate-fadeInUp" style={{ width: '100%', maxWidth: '340px', flex: '0 0 auto' }}>
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            <div className="relative mb-5">
              <div
                className="rounded-full overflow-hidden ring-4 ring-slate-100 shadow-lg"
                style={{ width: '120px', height: '120px' }}
              >
                {getAvatarDisplay()}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute z-10 flex items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:scale-110 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                style={{
                  bottom: '2px',
                  right: '-2px',
                  width: '38px',
                  height: '38px',
                  background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                  color: 'white',
                }}
                title="Upload Photo"
              >
                <Camera size={16} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* Name & Info */}
            <h2 className="font-bold text-slate-900" style={{ fontSize: 'var(--text-xl)' }}>{profile.full_name}</h2>
            <p className="text-slate-500 mt-1" style={{ fontSize: 'var(--text-sm)' }}>{profile.designation}</p>
            {profile.department && (
              <p className="text-slate-400 mt-0.5" style={{ fontSize: 'var(--text-xs)' }}>{profile.department}</p>
            )}
            <span
              className="badge mt-3"
              style={{
                background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))',
                color: '#3b82f6',
                border: '1px solid rgba(59,130,246,0.15)',
              }}
            >
              {profile.role}
            </span>

            {/* Photo Actions */}
            <div className="flex gap-3 mt-3">
              {(profile.profile_photo || profile.profile_avatar) && (
                <button
                  onClick={() => setShowRemoveConfirm(true)}
                  className="text-xs text-red-500 hover:text-red-700 transition-colors font-medium"
                >
                  Remove photo
                </button>
              )}
              <button
                onClick={() => setShowAvatarPicker(true)}
                className="text-xs text-primary-600 hover:text-primary-800 transition-colors font-medium flex items-center gap-1"
              >
                <Smile size={12} /> Choose avatar
              </button>
            </div>

            {/* Divider & Buttons */}
            <div className="w-full mt-6 pt-6 border-t border-slate-100 space-y-3">
              {!editing ? (
                <button onClick={() => setEditing(true)} className="btn-primary w-full">
                  <Edit2 size={16} /> Edit Profile
                </button>
              ) : (
                <>
                  <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
                    <Save size={16} /> {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button onClick={handleCancel} className="btn-secondary w-full">Cancel</button>
                </>
              )}
              <button
                onClick={() => navigate('/gallery')}
                className="btn-secondary w-full"
              >
                <GalleryHorizontalEnd size={16} /> View Gallery
              </button>
            </div>
          </div>
        </div>

        {/* Right Content */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Profile Details Card */}
          <div className="card animate-fadeInUp stagger-1">
            <div className="flex items-center justify-between mb-5">
              <h1 className="page-title" style={{ fontSize: 'var(--text-xl)' }}>Profile Details</h1>
              {editing && (
                <span className="badge bg-blue-50 text-blue-600 border border-blue-100">Editing</span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <InfoField icon={User} label="Full Name" value={formData.full_name} field="full_name" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={User} label="Employee ID" value={formData.employee_id} field="employee_id" editing={editing} onChange={handleFieldChange} disabled />
              <InfoField icon={Briefcase} label="Designation" value={formData.designation} field="designation" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={Mail} label="Email" value={formData.email} field="email" type="email" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={Phone} label="Phone" value={formData.phone} field="phone" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={Building} label="Department" value={formData.department} field="department" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={Calendar} label="Date of Joining" value={formData.date_of_joining} field="date_of_joining" type="date" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={BookOpen} label="Qualification" value={formData.qualification} field="qualification" editing={editing} onChange={handleFieldChange} />
              <InfoField icon={Briefcase} label="Specialization" value={formData.specialization} field="specialization" editing={editing} onChange={handleFieldChange} />
              <div className="animate-fadeInUp">
                <label className="block font-medium text-slate-500 mb-1" style={{ fontSize: 'var(--text-xs)' }}>Experience</label>
                <div className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-slate-50/60">
                  <Calendar size={16} className="text-slate-400 flex-shrink-0" />
                  <span className="text-slate-800 font-medium" style={{ fontSize: 'var(--text-sm)' }}>{profile.experience || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Photo Gallery Card */}
          <div className="card animate-fadeInUp stagger-2">
            <div className="flex items-center justify-between mb-5">
              <h2 className="flex items-center gap-2.5 font-bold text-slate-900" style={{ fontSize: 'var(--text-lg)' }}>
                <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center">
                  <ImagePlus size={18} className="text-purple-500" />
                </div>
                Photo Gallery
              </h2>
              <span className="text-slate-400" style={{ fontSize: 'var(--text-xs)' }}>{photos.length}/5 photos</span>
            </div>
            <PhotoGallery
              photos={photos}
              activePhotoId={photos.find((p) => p.is_active)?.id}
              onSelect={handleSelectPhoto}
              onDelete={handleDeletePhoto}
            />
            {photos.length === 0 && (
              <div className="text-center py-10 rounded-2xl bg-slate-50/60 border border-dashed border-slate-200">
                <ImagePlus size={32} className="text-slate-300 mx-auto mb-3" />
                <p className="text-slate-400" style={{ fontSize: 'var(--text-sm)' }}>
                  No photos uploaded yet. Click the camera icon to upload your first photo.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {preview && (
        <PhotoEditorModal
          preview={preview}
          onConfirm={handleUploadConfirm}
          onCancel={() => { URL.revokeObjectURL(preview); setPreview(null); }}
          uploading={uploading}
        />
      )}

      {showRemoveConfirm && (
        <RemoveConfirmModal
          onConfirm={handleRemoveConfirm}
          onCancel={() => setShowRemoveConfirm(false)}
          removing={removing}
        />
      )}

      {showAvatarPicker && (
        <AvatarPicker
          currentAvatar={profile.profile_avatar}
          onSelect={handleSelectAvatar}
          onCancel={() => setShowAvatarPicker(false)}
        />
      )}
    </div>
  );
}