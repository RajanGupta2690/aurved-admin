/**
 * Profile Page
 * User profile display and editing
 */

import { useState, useEffect } from 'react';
import { Loader, Upload, Edit2, X } from 'lucide-react';
import { useForm } from '../../../../../hooks/useForm';
import { profileSchema, type ProfileFormData } from '../../../../../schemas/auth';
import { useAuthContext } from '../../../../../hooks/useAuth';
import { FormInput } from '../../../../../shared/ui/FormInput';
import { strings } from '../../../../../strings/en';

export default function ProfilePage() {
  const { user, isLoading, error, fetchProfile, updateProfile, uploadAvatar } = useAuthContext();
  const [isEditing, setIsEditing] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
    reset,
    watch,
  } = useForm({ schema: profileSchema });

  useEffect(() => {
    if (!user) {
      fetchProfile();
    } else {
      reset({
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        bio: user.bio || '',
      });
      if (user.avatar) {
        setAvatarPreview(user.avatar);
      }
    }
  }, [user]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setSubmitError(null);
      const url = await uploadAvatar(file);
      setAvatarPreview(url);
      await updateProfile({ avatar: url });
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to upload avatar');
    }
  };

  const onSubmit = async (data: ProfileFormData) => {
    setSubmitError(null);
    try {
      await updateProfile(data);
      setIsEditing(false);
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to update profile');
    }
  };

  if (isLoading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-charcoal-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="text-center">
          <p className="text-danger-600 mb-4">Failed to load profile</p>
          <button
            onClick={fetchProfile}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-all"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-charcoal-900">My Profile</h1>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-charcoal-200 text-charcoal-700 hover:bg-charcoal-50 transition-all min-h-[44px]"
            aria-label={isEditing ? 'Cancel editing' : 'Edit profile'}
          >
            {isEditing ? (
              <>
                <X size={18} />
                Cancel
              </>
            ) : (
              <>
                <Edit2 size={18} />
                Edit
              </>
            )}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start">
            <span className="text-danger-600 mr-3 flex-shrink-0 mt-0.5">⚠</span>
            <p className="text-sm text-danger-700">{error}</p>
          </div>
        )}

        {submitError && (
          <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start">
            <span className="text-danger-600 mr-3 flex-shrink-0 mt-0.5">⚠</span>
            <p className="text-sm text-danger-700">{submitError}</p>
          </div>
        )}

        {/* Profile card */}
        <div className="bg-white rounded-lg shadow-card overflow-hidden">
          {/* Avatar section */}
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 h-32" />

          <div className="px-6 md:px-8 pb-8">
            {/* Avatar */}
            <div className="relative -mt-16 mb-6">
              <div className="relative inline-block">
                <img
                  src={
                    avatarPreview ||
                    user.avatar ||
                    `https://api.dicebear.com/9.x/avataaars/svg?seed=${user.name}`
                  }
                  alt={user.name}
                  className="w-32 h-32 rounded-full border-4 border-white object-cover bg-charcoal-100"
                />
                {isEditing && (
                  <label className="absolute bottom-0 right-0 p-2 bg-primary-500 text-white rounded-full cursor-pointer hover:bg-primary-600 transition-colors">
                    <Upload size={18} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="sr-only"
                      aria-label="Upload avatar"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Profile form or display */}
            {isEditing ? (
              <form onSubmit={handleSubmit(onSubmit) as any}>
                <div className="space-y-5">
                  <FormInput
                    label={strings.common.name}
                    placeholder="Enter your name"
                    {...register('name')}
                    error={errors.name?.message}
                    required
                  />

                  <FormInput
                    label={strings.common.email}
                    placeholder="Enter your email"
                    type="email"
                    {...register('email')}
                    error={errors.email?.message}
                    required
                  />

                  <FormInput
                    label={strings.common.phone}
                    placeholder="Enter your phone number"
                    type="tel"
                    {...register('phone')}
                    error={errors.phone?.message}
                  />

                  <div>
                    <label className="block text-sm font-medium text-charcoal-800 mb-2">Bio</label>
                    <textarea
                      {...register('bio')}
                      placeholder="Tell us about yourself"
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-charcoal-200 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 resize-none min-h-[100px]"
                      aria-describedby={errors.bio ? 'bio-error' : undefined}
                    />
                    {errors.bio && (
                      <p id="bio-error" className="mt-1.5 text-sm text-danger-600">
                        {errors.bio?.message as string}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-3 px-4 border-2 border-charcoal-200 text-charcoal-700 rounded-lg font-medium hover:bg-charcoal-50 transition-all min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !isValid}
                    className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader size={18} className="mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      strings.common.save
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-charcoal-600 mb-1">Name</h3>
                  <p className="text-lg text-charcoal-900">{user.name}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-charcoal-600 mb-1">Email</h3>
                  <p className="text-lg text-charcoal-900">{user.email}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-charcoal-600 mb-1">Role</h3>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-700">
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-charcoal-600 mb-1">Institution</h3>
                  <p className="text-lg text-charcoal-900">{user.institution.name}</p>
                </div>

                {user.phone && (
                  <div>
                    <h3 className="text-sm font-medium text-charcoal-600 mb-1">Phone</h3>
                    <p className="text-lg text-charcoal-900">{user.phone}</p>
                  </div>
                )}

                {user.bio && (
                  <div>
                    <h3 className="text-sm font-medium text-charcoal-600 mb-1">Bio</h3>
                    <p className="text-charcoal-700">{user.bio}</p>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-medium text-charcoal-600 mb-1">Member since</h3>
                  <p className="text-charcoal-700">
                    {new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
