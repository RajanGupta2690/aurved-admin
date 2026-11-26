/**
 * Authentication Service
 * Mock implementation for Phase 4 development
 * Will be replaced with actual backend API in Phase 5
 */

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'teacher' | 'admin' | 'principal';
  institution: { id: string; name: string };
  bio?: string;
  phone?: string;
  createdAt: string;
}

export interface Settings {
  account: { notifyEmail: boolean; notifyPhone: boolean };
  institution: { autoSync: boolean; reportFrequency: 'daily' | 'weekly' | 'monthly' };
  notifications: { classUpdates: boolean; marksPosted: boolean; staffMessages: boolean };
  security: { twoFactor: boolean; sessionTimeout: number };
}

class AuthService {
  private mockDelay(): Promise<void> {
    const delay = Math.random() * 300 + 500; // 500-800ms
    return new Promise((resolve) => setTimeout(resolve, delay));
  }

  async loginUser(
    email: string,
    password: string,
    rememberMe: boolean,
  ): Promise<{ token: string; user: User; rememberMe: boolean }> {
    await this.mockDelay();

    // Mock validation
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    if (password.length < 8) {
      throw new Error('Invalid credentials');
    }

    const mockUser: User = {
      id: 'user-' + Math.random().toString(36).substr(2, 9),
      email,
      name: email.split('@')[0].replace(/\./g, ' ').split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      role: 'teacher',
      institution: { id: 'inst-001', name: 'Springfield High School' },
      createdAt: new Date().toISOString(),
    };

    return {
      token: 'mock-jwt-token-' + Math.random().toString(36).substr(2, 20),
      user: mockUser,
      rememberMe,
    };
  }

  async signupUser(
    email: string,
    password: string,
    institution: string,
    role: 'teacher' | 'admin' | 'principal',
  ): Promise<{ userId: string; token: string }> {
    await this.mockDelay();

    if (!email || !password || !institution || !role) {
      throw new Error('All fields are required');
    }

    const userId = 'user-' + Math.random().toString(36).substr(2, 9);
    const token = 'mock-jwt-token-' + Math.random().toString(36).substr(2, 20);

    return { userId, token };
  }

  async requestPasswordReset(email: string): Promise<{ resetId: string; expiresIn: number }> {
    await this.mockDelay();

    if (!email) {
      throw new Error('Email is required');
    }

    return {
      resetId: 'reset-' + Math.random().toString(36).substr(2, 15),
      expiresIn: 15 * 60 * 1000, // 15 minutes
    };
  }

  async verifyOTP(resetId: string, otp: string): Promise<{ verified: boolean }> {
    await this.mockDelay();

    if (!resetId || !otp) {
      throw new Error('Reset ID and OTP are required');
    }

    // Mock: accept any 6-digit OTP
    if (!/^\d{6}$/.test(otp)) {
      throw new Error('Invalid OTP format');
    }

    return { verified: true };
  }

  async resetPassword(resetId: string, newPassword: string): Promise<{ success: boolean }> {
    await this.mockDelay();

    if (!resetId || !newPassword) {
      throw new Error('Reset ID and new password are required');
    }

    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    return { success: true };
  }

  async fetchUserProfile(): Promise<User> {
    await this.mockDelay();

    return {
      id: 'user-001',
      email: 'john.doe@example.com',
      name: 'John Doe',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=John',
      role: 'teacher',
      institution: { id: 'inst-001', name: 'Springfield High School' },
      bio: 'Passionate educator with 5+ years of experience',
      phone: '+1-555-123-4567',
      createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  async updateUserProfile(updates: Partial<User>): Promise<User> {
    await this.mockDelay();

    const currentUser = await this.fetchUserProfile();
    return { ...currentUser, ...updates };
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean }> {
    await this.mockDelay();

    if (!oldPassword || !newPassword) {
      throw new Error('Old and new passwords are required');
    }

    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    if (oldPassword === newPassword) {
      throw new Error('New password must be different from old password');
    }

    return { success: true };
  }

  async fetchSettings(): Promise<Settings> {
    await this.mockDelay();

    return {
      account: { notifyEmail: true, notifyPhone: false },
      institution: { autoSync: true, reportFrequency: 'weekly' },
      notifications: { classUpdates: true, marksPosted: true, staffMessages: false },
      security: { twoFactor: false, sessionTimeout: 30 * 60 * 1000 },
    };
  }

  async updateSettings(settings: Partial<Settings>): Promise<Settings> {
    await this.mockDelay();

    const currentSettings = await this.fetchSettings();
    return {
      account: { ...currentSettings.account, ...(settings.account || {}) },
      institution: { ...currentSettings.institution, ...(settings.institution || {}) },
      notifications: { ...currentSettings.notifications, ...(settings.notifications || {}) },
      security: { ...currentSettings.security, ...(settings.security || {}) },
    };
  }

  async uploadAvatar(file: File): Promise<{ url: string }> {
    await this.mockDelay();

    if (!file) {
      throw new Error('File is required');
    }

    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('File must be less than 5MB');
    }

    // Mock: return a data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({ url: e.target?.result as string });
      };
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      reader.readAsDataURL(file);
    });
  }
}

export const authService = new AuthService();
