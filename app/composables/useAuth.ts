import { ref } from 'vue'

export interface UserState {
  userId: string
  email: string
  role: string
  fullName: string
  avatar?: string | null
}

export function useAuth() {
  const user = useState<UserState | null>('auth_user', () => null)
  const loading = useState<boolean>('auth_loading', () => false)
  const initialized = useState<boolean>('auth_initialized', () => false)

  async function fetchUser() {
    loading.value = true
    try {
      const res: any = await $fetch('/api/auth/me')
      if (res && res.success && res.user) {
        user.value = {
          userId: res.user.id,
          email: res.user.email,
          role: res.user.role,
          fullName: res.user.fullName,
          avatar: res.user.avatar || null,
        }
      } else {
        user.value = null
      }
    } catch {
      user.value = null
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function login(email: string, password: string):Promise<{ success: boolean; error?: string }> {
    loading.value = true
    try {
      const res: any = await $fetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      if (res && res.success && res.user) {
        user.value = {
          userId: res.user.userId || res.user.id,
          email: res.user.email,
          role: res.user.role,
          fullName: res.user.fullName,
          avatar: res.user.avatar || null,
        }
        return { success: true }
      }
      return { success: false, error: 'Login failed' }
    } catch (err: any) {
      const msg = err?.data?.statusMessage || err?.data?.message || err?.message || 'Login failed'
      return { success: false, error: msg }
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore
    } finally {
      user.value = null
    }
  }

  async function updateAvatar(avatar: string | null): Promise<{ success: boolean; error?: string }> {
    try {
      const res: any = await $fetch('/api/auth/profile', {
        method: 'PUT',
        body: { avatar },
      })
      if (res?.success && res.user) {
        user.value = {
          userId: res.user.id,
          email: res.user.email,
          role: res.user.role,
          fullName: res.user.fullName,
          avatar: res.user.avatar || null,
        }
        return { success: true }
      }
      return { success: false, error: 'Could not update profile picture.' }
    } catch (err: any) {
      const msg =
        err?.data?.statusMessage ||
        err?.data?.message ||
        err?.message ||
        'Could not update profile picture.'
      return { success: false, error: msg }
    }
  }

  return {
    user,
    loading,
    initialized,
    fetchUser,
    login,
    logout,
    updateAvatar,
  }
}
