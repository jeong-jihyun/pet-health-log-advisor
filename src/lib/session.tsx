"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { PetRecord } from "./pet";
import type { Me } from "./auth";
import { pets as demoPets } from "./demo";

export type SessionUser = Me & { admin?: boolean; partner?: boolean; notifyMail?: boolean; notifyWish?: boolean };
type Ctx = {
  loading: boolean;
  user: SessionUser | null;
  pets: PetRecord[];
  /** 로그인 전에는 예시 반려동물을 보여 줍니다 */
  isDemo: boolean;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
};

const DEMO: PetRecord[] = demoPets.map((p) => ({
  id: p.id, name: p.name, species: p.species, breed: p.breed, sex: p.sex, neutered: false,
  birth: p.birth, weightKg: p.weightKg, photoUrl: p.photo ?? null, memo: "", tone: p.tone,
}));

const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [pets, setPets] = useState<PetRecord[]>([]);

  const reload = useCallback(async () => {
    try {
      const me = await fetch("/api/me", { cache: "no-store" }).then((r) => r.json());
      setUser(me.user ?? null);
      if (me.user) {
        const p = await fetch("/api/pets", { cache: "no-store" }).then((r) => r.json());
        setPets(p.pets ?? []);
      } else setPets([]);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await reload();
  }, [reload]);

  // 처음 한 번 로그인 상태를 불러온다(상태 변경은 fetch가 끝난 뒤 일어남)
  useEffect(() => { const t = setTimeout(() => { void reload(); }, 0); return () => clearTimeout(t); }, [reload]);

  const isDemo = !loading && !user;
  return (
    <SessionCtx.Provider value={{ loading, user, pets: user ? pets : isDemo ? DEMO : [], isDemo, reload, logout }}>
      {children}
    </SessionCtx.Provider>
  );
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("SessionProvider missing");
  return c;
}
