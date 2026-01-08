import { useEffect, useState } from "react";
import api from "../lib/api";

type Notice = { id: number; message: string; read: boolean; createdAt: string };

export default function Notifications() {
  const [items, setItems] = useState<Notice[]>([]);
  const [err, setErr] = useState("");

  async function load() {
    setErr("");
    try {
      const res = await api.get("/notifications");
      setItems(res.data);
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Load failed");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="page-grid">
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Notifications</h2>
            <p className="muted">Updates about task assignments, comments, and progress.</p>
          </div>
          <button className="btn btn--ghost" onClick={load}>
            Refresh
          </button>
        </div>
        {err && <div className="alert">{err}</div>}
        <div className="notification-list">
          {items.map((n) => (
            <div key={n.id} className="notification">
              <div className="notification__text">{n.message}</div>
              <div className="notification__meta">
                <span className={n.read ? "badge badge--muted" : "badge"}>
                  {n.read ? "Read" : "New"}
                </span>
                <span className="muted">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
          {!items.length && <p className="muted">No notifications right now.</p>}
        </div>
      </section>
    </div>
  );
}
