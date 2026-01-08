import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../lib/api";
import ProgressBar from "../components/ProgressBar";
import { useAuth } from "../contexts/AuthContext";

type Comment = { id: number; content: string; author?: { name: string } };
type AssignedUser = { id: number; name: string };
const getAssignedUserId = (member: AssignedUser) => member.id;

type Task = {
  id: number;
  title: string;
  description?: string;
  progress?: number;
  status?: string;
  assignedUsers?: AssignedUser[];
  project?: { id: number; owner?: { id: number } };
};

type User = { id: number; name: string };

export default function TaskDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [text, setText] = useState("");
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("TODO");
  const [assignees, setAssignees] = useState<number[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setErr("");
    try {
      const [tasksRes, commentsRes] = await Promise.all([api.get("/tasks"), api.get(`/comments?taskId=${id}`)]);
      const taskList = tasksRes.data as Task[];
      const found = taskList.find((x: Task) => String(x.id) === id) ?? null;
      setTask(found);
      setTitle(found?.title ?? "");
      setDetails(found?.description ?? "");
      setProgress(found?.progress ?? 0);
      setStatus(found?.status ?? "TODO");
      setAssignees((found?.assignedUsers ?? []).map(getAssignedUserId));
      setComments(commentsRes.data);
      const isOwner = found?.project?.owner?.id === user?.id;
      if (isOwner) {
        const usersRes = await api.get("/users");
        setUsers(usersRes.data);
      } else {
        setUsers([]);
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Load failed");
    }
  }

  async function addComment() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      await api.post("/comments", { content: text, taskId: Number(id) });
      setText("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function updateProgress() {
    setBusy(true);
    try {
      await Promise.all([
        api.put(`/tasks/${id}/progress`, { progress }),
        api.put(`/tasks/${id}/status`, { status }),
      ]);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus() {
    setBusy(true);
    try {
      await api.put(`/tasks/${id}/status`, { status });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function updateAssignees() {
    setBusy(true);
    try {
      await api.put(`/tasks/${id}/assignees`, { userIds: assignees });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function updateDetails() {
    setBusy(true);
    try {
      await api.put(`/tasks/${id}`, { title, description: details });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function deleteTask() {
    if (!window.confirm("Delete this task?")) return;
    setBusy(true);
    try {
      await api.delete(`/tasks/${id}`);
      nav("/tasks");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    load();
  }, [id, user?.id]);

  if (!task) {
    return (
      <div className="card">
        <p className="muted">Task not found.</p>
        <button className="btn btn--ghost" onClick={() => nav("/tasks")}>Back</button>
      </div>
    );
  }

  const isOwner = task.project?.owner?.id === user?.id;
  const isAssigned = task.assignedUsers?.some((u) => u.id === user?.id);
  const canEditTask = isOwner || isAssigned;
  const canManageTask = isOwner;
  const canComment = isOwner || isAssigned;

  return (
    <div className="page-grid">
      <section className="card">
        <div className="card__header">
          <div>
            <h2>{task.title}</h2>
            <p className="muted">{task.description ?? "No description provided."}</p>
          </div>
          <button className="btn btn--ghost" onClick={() => nav("/tasks")}>Back</button>
        </div>
        {err && <div className="alert">{err}</div>}
        {canManageTask && (
          <div className="form-grid">
            <label className="form__label">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
            <label className="form__label">Description</label>
            <input value={details} onChange={(e) => setDetails(e.target.value)} />
            <button className="btn btn--ghost" onClick={updateDetails} disabled={busy}>
              Save Details
            </button>
          </div>
        )}
        <ProgressBar value={task.progress ?? 0} />
        <div className="task-detail__meta">
          <div>
            <div className="form__label">Assigned team</div>
            <div className="chip-row">
              {task.assignedUsers?.length
                ? task.assignedUsers.map((u: AssignedUser) => (
                    <span key={u.id} className="chip">
                      {u.name}
                    </span>
                  ))
                : "No assignees"}
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card__header">
          <h3>Update progress</h3>
          {canManageTask && (
            <button className="btn btn--ghost" onClick={deleteTask} disabled={busy}>
              Delete Task
            </button>
          )}
        </div>
        <div className="form-grid">
          {canManageTask && (
            <>
              <label className="form__label">Assignees</label>
              <select
                multiple
                value={assignees.map(String)}
                onChange={(e) =>
                  setAssignees(Array.from(e.target.selectedOptions, (opt) => Number(opt.value)))
                }
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <button className="btn btn--ghost" onClick={updateAssignees} disabled={busy}>
                Save Assignees
              </button>
            </>
          )}
          <label className="form__label">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} disabled={!canEditTask}>
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
          </select>
          <button className="btn btn--ghost" onClick={updateStatus} disabled={busy || !canEditTask}>
            Save Status
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            disabled={!canEditTask}
          />
          <div className="progress-value">{progress}%</div>
          <button className="btn" onClick={updateProgress} disabled={busy || !canEditTask}>
            Save Progress
          </button>
          {!canEditTask && <p className="muted">Only assigned members or project owners can update status or progress.</p>}
        </div>
      </section>

      <section className="card">
        <div className="card__header">
          <h3>Comments</h3>
        </div>
        <div className="comment-list">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <div className="comment__author">{c.author?.name ?? "User"}</div>
              <div>{c.content}</div>
            </div>
          ))}
          {!comments.length && <p className="muted">No comments yet.</p>}
        </div>
        <div className="form-grid">
          <label className="form__label">Add a comment</label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share an update..."
            disabled={!canComment}
          />
          <button className="btn" onClick={addComment} disabled={busy || !canComment}>
            Post Comment
          </button>
          {!canComment && <p className="muted">Only assigned members or project owners can comment on this task.</p>}
        </div>
      </section>
    </div>
  );
}
