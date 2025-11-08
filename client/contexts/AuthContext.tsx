import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const loadingProfileRef = React.useRef(false);

  useEffect(() => {
    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state change:', event, session?.user?.email);

      if (loadingProfileRef.current) {
        console.log('Profile loading already in progress, skipping...');
        return;
      }

      try {
        if (session?.user) {
          loadingProfileRef.current = true;
          await loadUserProfile(session.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
        setUser(null);
      } finally {
        loadingProfileRef.current = false;
        setIsLoading(false);
        console.log('isLoading set to false');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const checkUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await loadUserProfile(session.user);
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserProfile = async (supabaseUser: SupabaseUser) => {
    console.log('loadUserProfile called for:', supabaseUser.email, 'ID:', supabaseUser.id);

    const userName = supabaseUser.user_metadata?.full_name ||
                    supabaseUser.user_metadata?.name ||
                    supabaseUser.email?.split('@')[0] ||
                    'User';

    console.log('Username will be:', userName);

    try {
      console.log('Fetching profile from database...');
      const { data: profile, error } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      console.log('Profile query result:', { profile, error });

      if (profile) {
        console.log('Profile found:', profile.name);
        setUser({
          id: supabaseUser.id,
          email: supabaseUser.email || '',
          name: profile.name,
        });
        console.log('User state set with existing profile');
      } else {
        console.log('No profile found, creating new one for:', userName);
        const { error: insertError } = await supabase.from('users_profile').insert({
          id: supabaseUser.id,
          name: userName,
        });

        if (insertError) {
          console.error('Error creating profile:', insertError);

          if (insertError.code === '23505') {
            console.log('Profile already exists (race condition), refetching...');
            const { data: existingProfile } = await supabase
              .from('users_profile')
              .select('*')
              .eq('id', supabaseUser.id)
              .single();

            if (existingProfile) {
              setUser({
                id: supabaseUser.id,
                email: supabaseUser.email || '',
                name: existingProfile.name,
              });
              console.log('User state set with refetched profile:', existingProfile.name);
              return;
            }
          }
        } else {
          console.log('Profile created successfully');
        }

        setUser({
          id: supabaseUser.id,
          email: supabaseUser.email || '',
          name: userName,
        });
        console.log('User state set with new profile');
      }
    } catch (error) {
      console.error('CATCH: Error loading profile:', error);
      setUser({
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        name: userName,
      });
      console.log('User state set in catch block');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        await supabase.from('users_profile').insert({
          id: data.user.id,
          name,
        });

        await loadUserProfile(data.user);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Failed to register');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        await loadUserProfile(data.user);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Failed to login');
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to login with Google');
    }
  };

  const loginWithApple = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to login with Apple');
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
  };

  const updateProfile = async (name: string) => {
    if (!user) throw new Error('No user logged in');

    const { error } = await supabase
      .from('users_profile')
      .upsert({
        id: user.id,
        name,
      });

    if (error) throw error;

    setUser({ ...user, name });
  };

  const updatePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) throw new Error('No user logged in');

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (signInError) throw new Error('Current password is incorrect');

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) throw updateError;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        register,
        loginWithGoogle,
        loginWithApple,
        logout,
        resetPassword,
        updateProfile,
        updatePassword,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
