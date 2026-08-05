import React, { useEffect, useRef, useState } from 'react';
import {
  User as UserIcon,
  Mail,
  Lock,
  LogOut,
  Sparkles,
  Camera,
  ChevronDown,
  X,
  Check
} from 'lucide-react';
import { authApi } from '../services/api';

interface UserProfile {
  _id?: string;
  name: string;
  email: string;
  role?: string;
  avatar?: string;
}

interface ProfilePageProps {
  userProfile: UserProfile | null;
  isLoggedIn: boolean;
  onSignOut: () => void;
  onGoSignIn: () => void;
  onProfileUpdate: (data: { name?: string; avatar?: string }) => Promise<void>;
}

export default function ProfilePage({ userProfile, isLoggedIn, onSignOut, onGoSignIn, onProfileUpdate }: ProfilePageProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resizes an image file to a small square-friendly JPEG data URL
  const resizeImage = (file: File, maxSize = 256): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Could not process image'));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => reject(new Error('Could not read image'));
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(file);
    });

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileMsg({ ok: false, text: 'Please choose an image file (JPG, PNG, etc).' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setProfileMsg({ ok: false, text: 'Image is too large (max 8MB).' });
      return;
    }
    setProfileMsg(null);
    setAvatarUploading(true);
    try {
      const dataUrl = await resizeImage(file);
      const res = await authApi.uploadAvatar(dataUrl);
      if (res.success && res.data?.url) {
        setEditAvatar(res.data.url);
        setProfileMsg({ ok: true, text: 'Photo uploaded — press Save Changes to apply.' });
      } else {
        setProfileMsg({ ok: false, text: res.message || 'Photo upload failed. Please try again.' });
      }
    } catch (err: any) {
      setProfileMsg({ ok: false, text: err?.message || 'Photo upload failed. Please try again.' });
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const startEdit = () => {
    setEditName(userProfile?.name || '');
    setEditAvatar(userProfile?.avatar || '');
    setProfileMsg(null);
    setEditing(true);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg(null);
    try {
      await onProfileUpdate({ name: editName.trim(), avatar: editAvatar.trim() || undefined });
      setProfileMsg({ ok: true, text: 'Profile updated successfully!' });
      setEditing(false);
    } catch {
      setProfileMsg({ ok: false, text: 'Could not update profile. Please try again.' });
    } finally {
      setProfileLoading(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsg({ ok: false, text: 'New password must be at least 6 characters.' });
      return;
    }
    setPwLoading(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setPwMsg({ ok: true, text: 'Password changed successfully!' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPwMsg({ ok: false, text: err.message || 'Could not change password.' });
    } finally {
      setPwLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
        <div className="bg-[#1d2022]/90 border border-[#c0c1ff]/30 rounded-3xl p-6 shadow-xl flex items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-white text-sm">Sign in to view your profile</h3>
            <p className="text-xs text-[#c7c4d7] mt-0.5">Track orders, manage your account and unlock VIP perks.</p>
          </div>
          <button
            onClick={onGoSignIn}
            className="bg-[#c0c1ff] text-[#1000a9] px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#8083ff] hover:text-white transition-all whitespace-nowrap"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const initials = (userProfile?.name || 'Luxe Member')
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Account Card */}
      <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-8 shadow-2xl text-center space-y-5">
        <div className="relative inline-block">
          {userProfile?.avatar ? (
            <img
              src={userProfile.avatar}
              alt="Profile"
              className="w-24 h-24 rounded-full ring-4 ring-[#c0c1ff]/50 mx-auto object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-[#c0c1ff]/20 text-[#c0c1ff] border-2 border-[#c0c1ff] flex items-center justify-center mx-auto text-3xl font-bold shadow-lg">
              {initials}
            </div>
          )}
          <span className="absolute bottom-0 right-0 bg-emerald-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full border-2 border-[#1d2022]">
            ACTIVE
          </span>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white font-display">{userProfile?.name || 'Luxe Member'}</h2>
          <p className="text-xs text-[#c0c1ff] font-mono mt-0.5">{userProfile?.email || 'member@luxemobile.com'}</p>
          <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#c0c1ff]/15 border border-[#c0c1ff]/30 text-[#c0c1ff] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            {userProfile?.role === 'admin' ? 'System Administrator' : 'Diamond Tier VIP Member'}
          </div>
        </div>

        <div className="pt-4 border-t border-[#464554]/30 flex items-center justify-between text-xs">
          <span className="text-[#c7c4d7]/60">Membership</span>
          <span className="font-bold text-[#c0c1ff] uppercase tracking-wider">VIP</span>
        </div>

        <div className="pt-2 flex flex-col gap-2">
          {!editing && (
            <button
              onClick={startEdit}
              className="w-full py-3 rounded-2xl bg-[#c0c1ff] text-[#1000a9] hover:bg-[#8083ff] hover:text-white text-xs font-bold transition-all active:scale-98 flex items-center justify-center gap-2"
            >
              <UserIcon className="w-4 h-4" /> Edit Profile
            </button>
          )}

          <button
            onClick={() => setPwOpen(!pwOpen)}
            className="w-full py-3 rounded-2xl bg-[#101415] text-[#c7c4d7] hover:text-white text-xs font-bold border border-[#464554]/30 transition-all active:scale-98 flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" /> Change Password <ChevronDown className={`w-4 h-4 transition-transform ${pwOpen ? 'rotate-180' : ''}`} />
          </button>

          <button
            onClick={onSignOut}
            className="w-full py-3 rounded-2xl bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold border border-red-500/20 transition-all active:scale-98 flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Sign Out of Account
          </button>
        </div>
      </div>

      {/* Edit Profile Form */}
      {editing && (
        <form onSubmit={saveProfile} className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[#c0c1ff]" /> Edit Profile
            </h3>
            <button type="button" onClick={() => setEditing(false)} className="text-[#c7c4d7] hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-[#c7c4d7]/70 tracking-wider block mb-1.5">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/50 text-sm text-white focus:border-[#c0c1ff] outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-[#c7c4d7]/70 tracking-wider block mb-1.5">Profile Photo</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#101415] border border-[#464554]/50 overflow-hidden flex items-center justify-center shrink-0">
                {editAvatar ? (
                  <img src={editAvatar} alt="Avatar preview" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="w-6 h-6 text-[#c7c4d7]/60" />
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarUploading}
                className="px-4 py-2.5 rounded-xl bg-[#c0c1ff]/10 text-[#c0c1ff] hover:bg-[#c0c1ff]/20 text-xs font-bold border border-[#c0c1ff]/30 transition-all disabled:opacity-60 flex items-center gap-2"
              >
                <Camera className="w-4 h-4" /> {avatarUploading ? 'Uploading...' : 'Change Photo'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFile}
              />
            </div>
            <p className="text-[10px] text-[#c7c4d7]/50 mt-1.5">Choose a photo from your device — it is resized automatically.</p>
          </div>

          {profileMsg && (
            <p className={`text-xs font-bold ${profileMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{profileMsg.text}</p>
          )}

          <button
            type="submit"
            disabled={profileLoading}
            className="w-full py-3 rounded-2xl bg-[#c0c1ff] text-[#1000a9] hover:bg-[#8083ff] hover:text-white text-xs font-bold transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" /> {profileLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Change Password Form */}
      {pwOpen && (
        <form onSubmit={changePassword} className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#c0c1ff]" /> Change Password
          </h3>
          <div>
            <label className="text-[10px] uppercase font-bold text-[#c7c4d7]/70 tracking-wider block mb-1.5">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/50 text-sm text-white focus:border-[#c0c1ff] outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-[#c7c4d7]/70 tracking-wider block mb-1.5">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/50 text-sm text-white focus:border-[#c0c1ff] outline-none"
            />
          </div>
          {pwMsg && (
            <p className={`text-xs font-bold ${pwMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{pwMsg.text}</p>
          )}
          <button
            type="submit"
            disabled={pwLoading}
            className="w-full py-3 rounded-2xl bg-[#101415] text-[#c7c4d7] hover:text-white border border-[#464554]/40 text-xs font-bold transition-all disabled:opacity-60"
          >
            {pwLoading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      {/* Account email info */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#1d2022]/60 border border-[#464554]/30">
        <Mail className="w-4 h-4 text-[#c0c1ff]" />
        <span className="text-xs text-[#c7c4d7]">
          Signed in as <span className="text-white font-bold">{userProfile?.email}</span>
        </span>
      </div>
    </div>
  );
}
