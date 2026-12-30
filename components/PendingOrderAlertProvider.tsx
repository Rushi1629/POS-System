"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Howl, Howler } from "howler";
import { toast } from "sonner";

import { useFetchActiveOrders } from "@/client/hooks/useOrder";

type PendingOrderAlertContextValue = {
  soundEnabled: boolean;
  toggleAlertSound: () => Promise<void>;
};

const PendingOrderAlertContext =
  createContext<PendingOrderAlertContextValue | null>(null);

export function usePendingOrderAlert() {
  const context = useContext(PendingOrderAlertContext);

  if (!context) {
    throw new Error(
      "usePendingOrderAlert must be used within PendingOrderAlertProvider",
    );
  }

  return context;
}

export default function PendingOrderAlertProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: orders = [] } = useFetchActiveOrders();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const alertSoundRef = useRef<Howl | null>(null);
  const testSoundRef = useRef<Howl | null>(null);

  const pendingTableCount = useMemo(
    () =>
      new Set(
        orders
          .filter((order) =>
            order.items.some(
              (item) =>
                item.orderItemStatus === "PENDING" && !item.isCancelled,
            ),
          )
          .map((order) => String(order.tableId)),
      ).size,
    [orders],
  );

  useEffect(() => {
    const alertSound = new Howl({
      src: ["/pending-order-alert.wav"],
      loop: true,
      preload: true,
      volume: 0.7,
    });
    const testSound = new Howl({
      src: ["/pending-order-alert.wav"],
      loop: false,
      preload: true,
      volume: 0.7,
    });

    alertSoundRef.current = alertSound;
    testSoundRef.current = testSound;

    return () => {
      alertSound.unload();
      testSound.unload();
      alertSoundRef.current = null;
      testSoundRef.current = null;
    };
  }, []);

  useEffect(() => {
    const alertSound = alertSoundRef.current;
    if (!alertSound) return;

    if (soundEnabled && pendingTableCount > 0) {
      if (!alertSound.playing()) alertSound.play();
    } else {
      alertSound.stop();
    }
  }, [pendingTableCount, soundEnabled]);

  useEffect(() => {
    if (!soundEnabled || pendingTableCount === 0) return;

    const alertSound = alertSoundRef.current;
    if (!alertSound) return;

    const unlockAlertSound = () => {
      document.removeEventListener("pointerdown", unlockAlertSound);
      document.removeEventListener("keydown", unlockAlertSound);

      if (Howler.ctx?.state !== "suspended") {
        if (!alertSound.playing()) alertSound.play();
        return;
      }

      void Howler.ctx
        .resume()
        .then(() => {
          if (!alertSound.playing()) alertSound.play();
        })
        .catch(() => {
          toast.error("Unable to enable notification sound");
        });
    };

    document.addEventListener("pointerdown", unlockAlertSound, { once: true });
    document.addEventListener("keydown", unlockAlertSound, { once: true });

    return () => {
      document.removeEventListener("pointerdown", unlockAlertSound);
      document.removeEventListener("keydown", unlockAlertSound);
    };
  }, [pendingTableCount, soundEnabled]);

  const toggleAlertSound = async () => {
    const nextSoundEnabled = !soundEnabled;
    setSoundEnabled(nextSoundEnabled);

    const alertSound = alertSoundRef.current;
    const testSound = testSoundRef.current;

    if (!nextSoundEnabled) {
      alertSound?.stop();
      testSound?.stop();
      return;
    }

    if (Howler.ctx?.state === "suspended") {
      try {
        await Howler.ctx.resume();
      } catch {
        toast.error("Unable to enable notification sound");
        setSoundEnabled(false);
        return;
      }
    }

    if (pendingTableCount > 0) {
      alertSound?.play();
    } else {
      testSound?.play();
    }
  };

  return (
    <PendingOrderAlertContext.Provider
      value={{ soundEnabled, toggleAlertSound }}
    >
      {children}
    </PendingOrderAlertContext.Provider>
  );
}
