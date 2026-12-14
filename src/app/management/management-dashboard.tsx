"use client";
import WaitlistControls from "@/components/waitlist-controls";
import WhatsAppPreviewTest from "@/components/whatsapp-preview-test";
import WaitlistSchedule from "@/components/waitlist-schedule";
import ManagementDangerZone from "@/components/management-danger-zone";
import ManagementOperations from "@/components/management-operations";
import StaffAccountManager from "@/components/staff-account-manager";

import SeatingSettings from "@/components/seating-settings";

import ManagementExtras from "@/components/management-extras";

import { useEffect, useRef, useState } from "react";

type Settings = {
  qr_rotation_seconds: string;
  qr_required: boolean;
  approval_required: boolean;
  queue_capacity: number;
  restaurant_name: string;
};

export default function ManagementPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const refreshStaff = () => {
      fetch("/api/management", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error("Manager access required.");
          return response.json();
        })
        .then((data) => {
          setSettings(data.settings);
        })
        .catch((err) => setError(err.message));
    };
    refreshStaff();
  }, []);

  const pending = useRef(Promise.resolve());
  const saveVersion = useRef(0);

  function save(changes: Partial<Settings>) {
    const version = ++saveVersion.current;
    pending.current = pending.current.then(() => persist(changes, version));
  }

  async function persist(changes: Partial<Settings>, version: number) {

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/management", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });

      if (!response.ok) throw new Error("Could not save settings.");

      setMessage("Settings saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      if (version === saveVersion.current) setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#111] text-white">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <header className="border-b border-white/20 pb-4"><h1>Management</h1></header>
        <WaitlistControls management />
        <div className="space-y-4">
            {error && (
              <p
                role="alert"
                className="mb-5 rounded-xl bg-red-500/10 p-4 text-red-300"
              >
                {error}
              </p>
            )}

            {message && (
              <p className="mb-5 rounded-xl bg-emerald-500/10 p-4 text-emerald-300">
                {message}
              </p>
            )}

            {settings && (
              <section
                id="restaurant-settings"
                className="space-y-4 border-b border-white/20 py-4"
              >
                <h2>Restaurant settings</h2>
                <label className="block text-sm">
                  Restaurant name
                  <input
                    value={settings.restaurant_name}
                    onBlur={(e) => { if (e.target.value.trim().length >= 2 && e.target.value.trim().length <= 80) save({ restaurant_name: e.target.value }); else setError("Enter a name between 2 and 80 characters."); }}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        restaurant_name: e.target.value,
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1218] p-3"
                  />
                </label>

                <label className="block text-sm">
                  QR rotation interval
                  <select
                    value={settings.qr_rotation_seconds}
                    onChange={(e) => { const changes = { qr_rotation_seconds: e.target.value }; setSettings({ ...settings, ...changes }); save(changes); }}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1218] p-3"
                  >
                    <option value="60">Every minute</option>
                    <option value="300">Every 5 minutes</option>
                    <option value="900">Every 15 minutes</option>
                    <option value="86400">Daily</option>
                  </select>
                </label>

                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.qr_required}
                    onChange={(e) => { const changes = { qr_required: e.target.checked }; setSettings({ ...settings, ...changes }); save(changes); }}
                  />
                  Require a valid rotating QR to register
                </label>

                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.approval_required}
                    onChange={(e) => { const changes = { approval_required: e.target.checked }; setSettings({ ...settings, ...changes }); save(changes); }}
                  />
                  Require reception confirmation
                </label>

                <label className="block text-sm">
                  Maximum waiting parties
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={settings.queue_capacity || ""}
                    onBlur={(e) => { if (Number.isInteger(e.target.valueAsNumber) && e.target.validity.valid) save({ queue_capacity: e.target.valueAsNumber }); else setError("Enter a capacity between 1 and 500."); }}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        queue_capacity: Number(e.target.value),
                      })
                    }
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1218] p-3"
                  />
                </label>

                {busy && <p role="status">Saving settings…</p>}
                <div className="mt-5 border-t border-[#817b71] pt-5">
                  <WaitlistSchedule endpoint="/api/public/waitlist-hours" />
                </div>
              </section>
            )}

            <section id="team-settings" className="space-y-3 border-b border-white/20 py-4">
              <h2>Staff accounts</h2>
              <StaffAccountManager />
            </section>
            <section id="floor-settings" className="bistro-settings-group">
              <h2>Tables and seating</h2>
              <ManagementExtras />
              <SeatingSettings />

            </section>
            <div className="grid gap-4">
              <ManagementOperations />
              <WhatsAppPreviewTest />
            </div>
            <ManagementDangerZone />
          </div>
      </div>
    </main>
  );
}
