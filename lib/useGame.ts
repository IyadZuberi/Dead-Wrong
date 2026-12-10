"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { GameState } from "./types";

export type Creds = { playerId?: string; token?: string; hostToken?: string };

/** One hook for TV and phones: realtime pings + 2.5 s poll → get_state; any client may call tick(). */
export function useGame(code: string, creds: Creds) {
  const [state, setState] = useState<GameState | null>(null);
  const [missing, setMissing] = useState(false);
  const offset = useRef(0);
  const credRef = useRef(creds);
  const busy = useRef(false);
  const lastTick = useRef(0);
  useEffect(() => { credRef.current = creds; });

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const c = credRef.current;
      const { data, error } = await supabase.rpc("get_state", { p_code: code, p_id: c.playerId ?? null, p_token: c.token ?? null, p_host: c.hostToken ?? null });
      if (error) return;
      if (!data) { setMissing(true); return; }
      offset.current = Date.parse((data as GameState).now) - Date.now();
      setState(data as GameState);
    } finally { busy.current = false; }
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

  return { state, missing, now, refresh };
}
