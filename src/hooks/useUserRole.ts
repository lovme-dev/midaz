import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useUserRole() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkRole = useCallback(async () => {
    if (!userId) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    try {
      // Read the user's roles directly (avoids ambiguous has_role overloads)
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      if (error) {
        console.error('user_roles query error:', error);
        setIsAdmin(false);
      } else {
        setIsAdmin(!!data);
      }

    } catch (e) {
      console.error('Role check failed:', e);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Depend on the user id only: token refreshes on tab focus create a new user
  // object and must not flash a loading screen that remounts the admin panel.
  useEffect(() => {
    if (authLoading) return;
    checkRole();
  }, [userId, authLoading, checkRole]);

  // Refresh function to manually re-check role
  const refreshRole = useCallback(() => {
    setLoading(true);
    checkRole();
  }, [checkRole]);

  return { isAdmin, loading, refreshRole };
}
