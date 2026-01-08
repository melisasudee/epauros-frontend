import { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

type Member = { id: number; name: string; email: string; role: string };
type Project = {
  id: number;
  name: string;
  description?: string;
  members?: Member[];
  isActive?: boolean;
  owner?: { id: number; name?: string; email?: string };
};

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<Member[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [memberSelections, setMemberSelections] = useState<Record<number, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setErr("");
    try {
      const [res, usersRes] = await Promise.all([api.get("/projects"), api.get("/users")]);
      setProjects(res.data);
      setUsers(usersRes.data);
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Load failed");
    }
  }

  async function create() {
    if (!name.trim()) return;
    setErr("");
    setBusy(true);
    try {
      await api.post("/projects", { name, description });
      setName("");
      setDescription("");
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(project: Project) {
    setEditId(project.id);
    setEditName(project.name);
    setEditDescription(project.description ?? "");
  }

  async function saveEdit() {
    if (!editId) return;
    setBusy(true);
    setErr("");
    try {
      await api.put(`/projects/${editId}`, {
        name: editName,
        description: editDescription,
      });
      setEditId(null);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function removeProject(id: number) {
    setBusy(true);
    setErr("");
    try {
      await api.delete(`/projects/${id}`);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  async function addMember(projectId: number) {
    const selected = memberSelections[projectId];
    if (!selected) {
      setErr("Select a user to add.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await api.post(`/projects/${projectId}/members`, { userId: Number(selected) });
      const updated = res.data;
      if (updated?.id) {
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setMemberSelections((prev) => ({ ...prev, [projectId]: "" }));
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Add member failed");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(projectId: number, userId: number) {
    setBusy(true);
    setErr("");
    try {
      const res = await api.delete(`/projects/${projectId}/members/${userId}`);
      const updated = res.data;
      if (updated?.id) {
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Remove member failed");
    } finally {
      setBusy(false);
    }
  }

  async function setProjectActive(projectId: number, isActive: boolean) {
    setBusy(true);
    setErr("");
    try {
      await api.put(`/projects/${projectId}`, { isActive });
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Update failed");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, [user?.id]);

  const activeProjects = projects.filter((p) => p.isActive !== false);
  const passiveProjects = projects.filter((p) => p.isActive === false);

  return (
    <div className="page-grid">
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Projects</h2>
            <p className="muted">Create and track active initiatives across the platform.</p>
          </div>
        </div>
        {err && <div className="alert">{err}</div>}
        <div className="form-grid">
          <div>
            <label className="form__label">Project name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New EPAUROS module" />
          </div>
          <div>
            <label className="form__label">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short overview" />
          </div>
          <button className="btn" onClick={create} disabled={busy}>
            {busy ? "Creating..." : "Create Project"}
          </button>
        </div>
      </section>

      <div className="project-columns">
        <section className="card project-column">
          <div className="card__header">
            <div>
              <h3>Active Projects</h3>
            </div>
          </div>
          <div className="card-grid">
            {activeProjects.map((p) => {
              const isOwner = p.owner?.id === user?.id;
              return (
              <div
                key={p.id}
                className={`card card--ghost project-item${p.isActive === false ? " project-item--passive" : " project-item--active"}`}
              >
                {editId === p.id ? (
                  <div className="form-grid">
                    <div>
                      <label className="form__label">Name</label>
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    </div>
                    <div>
                      <label className="form__label">Description</label>
                      <input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                    </div>
                    <div className="row">
                      <button className="btn" onClick={saveEdit} disabled={busy}>
                        {busy ? "Saving..." : "Save"}
                      </button>
                      <button className="btn btn--ghost" onClick={() => setEditId(null)} disabled={busy}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="card__title">{p.name}</div>
                    <p className="muted">{p.description ?? "No description provided."}</p>
                  </>
                )}

                {p.members?.length ? (
                  <div className="chip-row">
                    {p.members.map((m) => (
                      <span key={m.id} className="chip">
                        {m.name}
                        {isOwner && m.id !== p.owner?.id && (
                          <button
                            className="chip__remove"
                            onClick={() => removeMember(p.id, m.id)}
                            disabled={busy}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No members yet.</p>
                )}

                {isOwner && (
                  <div className="form-grid">
                    <div>
                      <label className="form__label">Add member</label>
                      <select
                        value={memberSelections[p.id] ?? ""}
                        onChange={(e) =>
                          setMemberSelections((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                      >
                        <option value="">Select user</option>
                        {users
                          .filter((u) => !p.members?.some((m) => m.id === u.id))
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.email})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="row">
                      <button
                        className="btn btn--ghost"
                        onClick={() => addMember(p.id)}
                        disabled={busy || !memberSelections[p.id]}
                      >
                        Add Member
                      </button>
                      <button
                        className="btn btn--ghost"
                        onClick={() => setProjectActive(p.id, false)}
                        disabled={busy}
                      >
                        Move to Passive
                      </button>
                      <button className="btn btn--ghost" onClick={() => startEdit(p)} disabled={busy}>
                        Edit
                      </button>
                      <button className="btn btn--ghost" onClick={() => removeProject(p.id)} disabled={busy}>
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
            })}
            {!activeProjects.length && <p className="muted">No active projects.</p>}
          </div>
        </section>

        <section className="card project-column">
          <div className="card__header">
            <div>
              <h3>Passive Projects</h3>
            </div>
          </div>
          <div className="card-grid">
            {passiveProjects.map((p) => {
              const isOwner = p.owner?.id === user?.id;
              return (
              <div
                key={p.id}
                className={`card card--ghost project-item${p.isActive === false ? " project-item--passive" : " project-item--active"}`}
              >
                {editId === p.id ? (
                  <div className="form-grid">
                    <div>
                      <label className="form__label">Name</label>
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    </div>
                    <div>
                      <label className="form__label">Description</label>
                      <input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                    </div>
                    <div className="row">
                      <button className="btn" onClick={saveEdit} disabled={busy}>
                        {busy ? "Saving..." : "Save"}
                      </button>
                      <button className="btn btn--ghost" onClick={() => setEditId(null)} disabled={busy}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="card__title">{p.name}</div>
                    <p className="muted">{p.description ?? "No description provided."}</p>
                  </>
                )}

                {p.members?.length ? (
                  <div className="chip-row">
                    {p.members.map((m) => (
                      <span key={m.id} className="chip">
                        {m.name}
                        {isOwner && m.id !== p.owner?.id && (
                          <button
                            className="chip__remove"
                            onClick={() => removeMember(p.id, m.id)}
                            disabled={busy}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No members yet.</p>
                )}

                {isOwner && (
                  <div className="form-grid">
                    <div>
                      <label className="form__label">Add member</label>
                      <select
                        value={memberSelections[p.id] ?? ""}
                        onChange={(e) =>
                          setMemberSelections((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                      >
                        <option value="">Select user</option>
                        {users
                          .filter((u) => !p.members?.some((m) => m.id === u.id))
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.email})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="row">
                      <button
                        className="btn btn--ghost"
                        onClick={() => addMember(p.id)}
                        disabled={busy || !memberSelections[p.id]}
                      >
                        Add Member
                      </button>
                      <button
                        className="btn btn--ghost"
                        onClick={() => setProjectActive(p.id, true)}
                        disabled={busy}
                      >
                        Move to Active
                      </button>
                      <button className="btn btn--ghost" onClick={() => startEdit(p)} disabled={busy}>
                        Edit
                      </button>
                      <button className="btn btn--ghost" onClick={() => removeProject(p.id)} disabled={busy}>
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
            })}
            {!passiveProjects.length && <p className="muted">No passive projects.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
