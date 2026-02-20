import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { useWalletAddress } from '@/hooks/useWalletAddress';

export function useAuth() {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [isSupabaseLoading, setIsSupabaseLoading] = useState(true);
  const { address: walletAddress, isConnected } = useWalletAddress();

  const adminWallet = import.meta.env.VITE_ADMIN_WALLET;
  const isAdmin = isConnected && walletAddress === adminWallet;

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSupabaseUser(session?.user ?? null);
      setIsSupabaseLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUser(session?.user ?? null);
      setIsSupabaseLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const mockEmail = localStorage.getItem('mockEmailVerified');
  const isEmailVerified = !!supabaseUser?.email_confirmed_at || !!mockEmail;

  return {
    user: supabaseUser, // Adding this for backward compatibility with my components
    loading: isSupabaseLoading, // Adding this for backward compatibility
    supabaseUser,
    isEmailVerified,
    walletAddress,
    isConnected,
    isAdmin,
    isLoading: isSupabaseLoading,
  };
}
