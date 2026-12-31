import { useState, useEffect } from "react";
import { getClientDb } from "../../lib/firebase";
import { type Menu, subscribeMenus } from "./storage";

export function useMenus(uid: string) {
  const [state, setState] = useState<{ uid: string; menus: Menu[]; error: boolean }>();
  useEffect(() => {
    let active = true;
    function publish(menus: Menu[], error = false) {
      if (active) setState({ uid, menus, error });
    }
    const stop = subscribeMenus(getClientDb(), uid, publish, () => publish([], true));
    return () => {
      active = false;
      stop();
    };
  }, [uid]);
  return state?.uid === uid ? state : undefined;
}
