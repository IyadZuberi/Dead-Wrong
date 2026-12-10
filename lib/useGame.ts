"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { GameState } from "./types";

export type Creds = { playerId?: string; token?: string; hostToken?: string };

/** One hook for TV and phones: realtime pings + 2.5 s poll → get_state; any client may call tick(). */
export function useGame(code: string, creds: Creds) {
  const [state, setState] = useState<GameState | null>(null);
  const [missing, setMissing] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const photoKey = useRef("");
  const offset = useRef(0);
  const credRef = useRef(creds);
  const busy = useRef(false);
  const again = useRef(false);
  const lastTick = useRef(0);
  useEffect(() => { credRef.current = creds; });
  const credKey = `${creds.playerId ?? ""}|${creds.token ?? ""}|${creds.hostToken ?? ""}`;

  const refresh = useCallback(async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    try {
      const c = credRef.current;
      const { data, error } = await supabase.rpc("get_state", { p_code: code, p_id: c.playerId || null, p_token: c.token || null, p_host: c.hostToken || null });
      if (error) return;
      if (!data) { setMissing(true); return; }
      offset.current = Date.parse((data as GameState).now) - Date.now();
      setState(data as GameState);
    } finally { busy.current = false; if (again.current) { again.current = false; void refresh(); } }
  }, [code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    void refresh();
    const poll = setInterval(refresh, 2500);
    const ch = supabase.channel(`room:${code}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `code=eq.${code}` }, () => void refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `room_code=eq.${code}` }, () => void refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "events", filter: `room_code=eq.${code}` }, () => void refresh())
      .subscribe();
    return () => { clearInterval(poll); void supabase.removeChannel(ch); };
  }, [code, refresh]);

  // Credentials arrive after hydration (localStorage): refetch right away so the first view is personalised.
  useEffect(() => { void refresh(); }, [credKey, refresh]);

  // Photos are fetched once per set of players that have one (never inside get_state: too heavy to poll).
  const need = state?.players.filter((p) => p.has_photo).map((p) => p.id).sort().join(",") ?? "";
  useEffect(() => {
    if (!need || photoKey.current === need) return;
    photoKey.current = need;
    void supabase.rpc("get_photos", { p_code: code }).then(({ data }) => { if (data) setPhotos(data as Record<string, string>); });
  }, [need, code]);

  const now = useCallback(() => Date.now() + offset.current, []);

  // Advance the game when the server clock or everyone's submissions say so. The RPC re-checks, so extra calls are harmless.
  useEffect(() => {
    const id = setInterval(async () => {
      const s = state; if (!s || s.room.phase === "lobby" || s.room.phase === "finished") return;
      const dl = s.room.deadline ? Date.parse(s.room.deadline) : Infinity;
      const humans = s.players.filter((p) => !p.is_bot && p.status === "alive");
      const allIn = s.room.phase === "writing" ? humans.every((p) => p.wrote) : s.room.phase === "voting" ? humans.every((p) => p.voted) : false;
      if ((now() >= dl || allIn) && Date.now() - lastTick.current > 1200) {
        lastTick.current = Date.now();
        await supabase.rpc("tick", { p_code: code });
        void refresh();
      }
    }, 600);
    return () => clearInterval(id);
  }, [state, code, now, refresh]);

  return { state, missing, now, refresh, photos };
}
