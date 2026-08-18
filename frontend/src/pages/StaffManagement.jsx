import { useState, useEffect, useCallback, useRef } from 'react';
import { staffAPI } from '../services/api';
import { Plus, ToggleLeft, ToggleRight, Search, Trash2, Pencil, Camera, X, Save } from 'lucide-react';
import PhotoEditorModal from '../components/PhotoEditorModal';

const VALID_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;

const initialFormData = {
  employee_id: '', full_name: '', email: '', password: '', role: 'Faculty',
  department: '', designation: '', phone: '', qualification: 'PG', specialization: '', date_of_joining: ''
};

function RemoveConfirmModal({ staffName, onConfirm, onCancel, removing }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-content max-w-sm animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="p-fluid-lg">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Remove Profile Photo</h3>
          <p className="text-sm text-slate-600">
            Are you sure you want to remove <strong>{staffName}</strong>'s profile photo? They will revert to the default avatar.
          </p>
        </div>
        <div className="flex gap-3 px-fluid-lg pb-fluid-lg">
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

export default function StaffManagement() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState(initialFormData);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editStaff, setEditStaff] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const res = await staffAPI.getAllStaff();
      setStaff(res.data.data);
    } catch (error) {
      console.error('Failed to fetch staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleEditFieldChange = useCallback((field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await staffAPI.createStaff(formData);
      alert('Staff created successfully');
      setShowForm(false);
      setFormData(initialFormData);
      fetchStaff();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to create staff');
    }
  };

  const startEdit = (s) => {
    setEditStaff(s);
    setEditForm({
      employee_id: s.employee_id || '',
      full_name: s.full_name,
      email: s.email,
      department: s.department || '',
      designation: s.designation || '',
      phone: s.phone || '',
      qualification: s.qualification || 'PG',
      specialization: s.specialization || '',
      date_of_joining: s.date_of_joining || '',
      role: s.role || 'Faculty'
    });
    setPhotoError('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffAPI.updateStaffById(editStaff.id, editForm);
      alert('Staff updated successfully');
      setEditStaff(null);
      setEditForm({});
      fetchStaff();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to update staff');
    } finally {
      setSaving(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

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
  };

  const handleUploadConfirm = async (blob) => {
    setUploading(true);
    setPhotoError('');
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('photo', blob, 'profile.jpg');
      const res = await staffAPI.uploadStaffPhoto(editStaff.id, formDataUpload);
      const newPhoto = res.data.profile_photo;
      setEditStaff((prev) => ({ ...prev, profile_photo: newPhoto }));
      setStaff((prev) => prev.map((s) => s.id === editStaff.id ? { ...s, profile_photo: newPhoto } : s));
      setPreview(null);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to upload photo';
      setPhotoError(errMsg);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveConfirm = async () => {
    setRemoving(true);
    setPhotoError('');
    try {
      await staffAPI.removeStaffPhoto(editStaff.id);
      setEditStaff((prev) => ({ ...prev, profile_photo: null }));
      setStaff((prev) => prev.map((s) => s.id === editStaff.id ? { ...s, profile_photo: null } : s));
      setShowRemoveConfirm(false);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to remove photo';
      setPhotoError(errMsg);
    } finally {
      setRemoving(false);
    }
  };

  const toggleActive = async (id) => {
    try {
      await staffAPI.toggleActive(id);
      fetchStaff();
    } catch (error) {
      alert('Failed to toggle status');
    }
  };

  const handleDelete = async (id) => {
    try {
      await staffAPI.deleteStaff(id);
      setDeleteConfirm(null);
      fetchStaff();
    } catch (error) {
      alert('Failed to delete staff');
    }
  };

  const filteredStaff = staff.filter(s =>
    s.full_name.toLowerCase().includes(search.toLowerCase()) ||
    s.employee_id.toLowerCase().includes(search.toLowerCase()) ||
    s.department.toLowerCase().includes(search.toLowerCase())
  );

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
            <h1 className="page-title">Staff Management</h1>
            <p className="page-subtitle">{filteredStaff.length} staff member{filteredStaff.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary animate-fadeInUp stagger-1">
            <Plus size={18} /> Add Staff
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card animate-fadeInUp stagger-2">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Add New Staff</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input className="input-field" placeholder="Employee ID" value={formData.employee_id} onChange={(e) => handleFieldChange('employee_id', e.target.value)} required />
            <input className="input-field" placeholder="Full Name" value={formData.full_name} onChange={(e) => handleFieldChange('full_name', e.target.value)} required />
            <input className="input-field" placeholder="Email" type="email" value={formData.email} onChange={(e) => handleFieldChange('email', e.target.value)} required />
            <input className="input-field" placeholder="Password" type="password" value={formData.password} onChange={(e) => handleFieldChange('password', e.target.value)} required />
            <select className="input-field" value={formData.role} onChange={(e) => handleFieldChange('role', e.target.value)}>
              <option value="Faculty">Faculty</option>
              <option value="HOD">HOD</option>
              <option value="IQAC">IQAC</option>
              <option value="Dean">Dean</option>
              <option value="Principal">Principal</option>
              <option value="Admin">Admin</option>
            </select>
            <input className="input-field" placeholder="Department" value={formData.department} onChange={(e) => handleFieldChange('department', e.target.value)} />
            <input className="input-field" placeholder="Designation" value={formData.designation} onChange={(e) => handleFieldChange('designation', e.target.value)} />
            <input className="input-field" placeholder="Phone" value={formData.phone} onChange={(e) => handleFieldChange('phone', e.target.value)} />
            <select className="input-field" value={formData.qualification} onChange={(e) => handleFieldChange('qualification', e.target.value)}>
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="PhD">PhD</option>
            </select>
            <input className="input-field" placeholder="Specialization" value={formData.specialization} onChange={(e) => handleFieldChange('specialization', e.target.value)} />
            <input className="input-field" type="date" value={formData.date_of_joining} onChange={(e) => handleFieldChange('date_of_joining', e.target.value)} />
            <div className="md:col-span-3 flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Create Staff</button>
            </div>
          </form>
        </div>
      )}

      <div className="relative animate-fadeInUp stagger-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input className="input-field pl-10" placeholder="Search by name, ID, or department..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="table-container animate-fadeInUp stagger-4">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Employee</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider w-12"></th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden sm:table-cell">Department</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Role</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden md:table-cell">Contact</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map((s, idx) => (
                <tr key={s.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors animate-fadeInUp stagger-${Math.min(idx % 6 + 1, 6)}`}>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-800">{s.full_name}</p>
                    <p className="text-xs text-slate-400">{s.employee_id}</p>
                    <p className="text-xs text-slate-400 sm:hidden">{s.department}</p>
                  </td>
                  <td className="py-3 px-4">
                    {s.profile_photo ? (
                      <img
                        src={staffAPI.getProfilePhotoUrl(s.profile_photo)}
                        alt={s.full_name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow-sm"
                      />
                    ) : s.profile_avatar ? (
                      <img
                        src={staffAPI.getAvatarUrl(`${s.profile_avatar}.svg`)}
                        alt={s.full_name}
                        className="w-9 h-9 rounded-full ring-2 ring-white shadow-sm"
                      />
                    ) : (
                      <div className="w-9 h-9 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                        <span className="text-xs font-semibold text-primary-700">
                          {s.full_name?.charAt(0) || 'U'}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 hidden sm:table-cell">{s.department}</td>
                  <td className="py-3 px-4"><span className="badge bg-primary-100 text-primary-700">{s.role}</span></td>
                  <td className="py-3 px-4 text-sm text-slate-600 hidden md:table-cell">{s.email}</td>
                  <td className="py-3 px-4">
                    <span className={`badge ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => toggleActive(s.id)} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title={s.is_active ? 'Deactivate' : 'Activate'}>
                        {s.is_active ? <ToggleRight size={20} className="text-green-500" /> : <ToggleLeft size={20} className="text-red-500" />}
                      </button>
                      <button onClick={() => startEdit(s)} className="p-1.5 hover:bg-primary-50 rounded-lg transition-colors" title="Edit staff">
                        <Pencil size={18} className="text-primary-400 hover:text-primary-600" />
                      </button>
                      <button onClick={() => setDeleteConfirm(s)} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors" title="Delete staff">
                        <Trash2 size={18} className="text-red-400 hover:text-red-600" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredStaff.length === 0 && (
          <div className="text-center py-16">
            <Search size={48} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-400 text-sm">No staff members found</p>
          </div>
        )}
      </div>

      {editStaff && (
        <div className="modal-backdrop" onClick={() => { setEditStaff(null); setEditForm({}); setPhotoError(''); }}>
          <div className="modal-content max-w-2xl p-fluid-lg animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Edit Staff - {editStaff.full_name}</h3>
            <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100">
              <div className="relative" style={{ width: '72px', height: '72px' }}>
                {editStaff.profile_photo ? (
                  <img
                    src={staffAPI.getProfilePhotoUrl(editStaff.profile_photo)}
                    alt={editStaff.full_name}
                    className="w-[72px] h-[72px] rounded-full object-cover ring-2 ring-white shadow-md"
                  />
                ) : editStaff.profile_avatar ? (
                  <img
                    src={staffAPI.getAvatarUrl(`${editStaff.profile_avatar}.svg`)}
                    alt={editStaff.full_name}
                    className="w-[72px] h-[72px] rounded-full ring-2 ring-white shadow-md"
                  />
                ) : (
                  <div className="w-[72px] h-[72px] bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center ring-2 ring-white shadow-md">
                    <span className="text-2xl font-bold text-primary-600">
                      {editStaff.full_name?.charAt(0) || 'U'}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute z-10 flex items-center justify-center rounded-full shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 hover:scale-110"
                  style={{
                    bottom: '0px',
                    right: '-4px',
                    width: '32px',
                    height: '32px',
                    backgroundColor: '#4f46e5',
                    color: 'white',
                  }}
                  title="Change Profile Photo"
                >
                  <Camera size={14} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800">{editStaff.full_name}</p>
                <p className="text-sm text-slate-500">{editStaff.employee_id}</p>
                {editStaff.profile_photo && (
                  <button
                    type="button"
                    onClick={() => setShowRemoveConfirm(true)}
                    className="text-xs text-red-600 hover:text-red-800 underline mt-1 transition-colors"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>

            {photoError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-100 animate-fadeInDown">{photoError}</div>
            )}

            <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Employee ID</label>
                <input className="input-field" value={editForm.employee_id || ''} onChange={(e) => handleEditFieldChange('employee_id', e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input className="input-field" value={editForm.full_name || ''} onChange={(e) => handleEditFieldChange('full_name', e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input className="input-field" type="email" value={editForm.email || ''} onChange={(e) => handleEditFieldChange('email', e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                <input className="input-field" value={editForm.department || ''} onChange={(e) => handleEditFieldChange('department', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                <input className="input-field" value={editForm.designation || ''} onChange={(e) => handleEditFieldChange('designation', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input className="input-field" value={editForm.phone || ''} onChange={(e) => handleEditFieldChange('phone', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select className="input-field" value={editForm.role || 'Faculty'} onChange={(e) => handleEditFieldChange('role', e.target.value)}>
                  <option value="Faculty">Faculty</option>
                  <option value="HOD">HOD</option>
                  <option value="IQAC">IQAC</option>
                  <option value="Dean">Dean</option>
                  <option value="Principal">Principal</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                <select className="input-field" value={editForm.qualification || 'PG'} onChange={(e) => handleEditFieldChange('qualification', e.target.value)}>
                  <option value="UG">UG</option>
                  <option value="PG">PG</option>
                  <option value="PhD">PhD</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
                <input className="input-field" value={editForm.specialization || ''} onChange={(e) => handleEditFieldChange('specialization', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date of Joining</label>
                <input className="input-field" type="date" value={editForm.date_of_joining || ''} onChange={(e) => handleEditFieldChange('date_of_joining', e.target.value)} />
              </div>
              <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                <button type="button" onClick={() => { setEditStaff(null); setEditForm({}); setPhotoError(''); }} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Update Staff'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {preview && (
        <PhotoEditorModal
          preview={preview}
          onConfirm={handleUploadConfirm}
          onCancel={() => { URL.revokeObjectURL(preview); setPreview(null); }}
          uploading={uploading}
        />
      )}

      {showRemoveConfirm && editStaff && (
        <RemoveConfirmModal
          staffName={editStaff.full_name}
          onConfirm={handleRemoveConfirm}
          onCancel={() => setShowRemoveConfirm(false)}
          removing={removing}
        />
      )}

      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-content max-w-md p-fluid-lg animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Staff Member</h3>
            <p className="text-slate-600 mb-1">Are you sure you want to delete <strong>{deleteConfirm.full_name}</strong> ({deleteConfirm.employee_id})?</p>
            <p className="text-sm text-red-500 mb-6">This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm.id)} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
