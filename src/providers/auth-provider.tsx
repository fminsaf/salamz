import { supabase } from "@/utils/supabase";
import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type AuthContextType = {
  session: Session | null;
  loading: boolean;
  recoveryMode: boolean;
  finishRecovery: () => void;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  loading: true,
  recoveryMode: false,
  finishRecovery: () => {},
});

function parseRecoveryTokens(url: string) {
  try {
    const parsed = new URL(url);
    const params = new URLSearchParams(parsed.search);
    const fragmentParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
    const get = (key: string) => params.get(key) ?? fragmentParams.get(key);
    if (get("type") !== "recovery") return null;
    const access_token = get("access_token");
    const refresh_token = get("refresh_token");
    if (!access_token || !refresh_token) return null;
    return { access_token, refresh_token };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const finishRecovery = () => setRecoveryMode(false);

  useEffect(() => {
    let mounted = true;

    const handleUrl = async (url: string | null) => {
      if (!url) return;
      const tokens = parseRecoveryTokens(url);
      if (!tokens) return;
      const { data, error } = await supabase.auth.setSession(tokens);
      if (error) {
        console.warn("Password recovery link could not be accepted:", error.message);
        return;
      }
      if (mounted) {
        setSession(data.session);
        setRecoveryMode(true);
        router.replace("/(auth)/reset-password");
      }
    };

    Linking.getInitialURL().then(handleUrl).catch((error) => {
      console.warn("Could not read initial deep link:", error);
    });
    const linkSubscription = Linking.addEventListener("url", ({ url }) => {
      void handleUrl(url);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error.message);
      if (mounted) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      linkSubscription.remove();
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, loading, recoveryMode, finishRecovery }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
