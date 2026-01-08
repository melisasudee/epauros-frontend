import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ProgressBar from "./ProgressBar";

type TaskCardProps = {
  task: any;
  canEdit?: boolean;
  onSaveProgress?: (taskId: number, progress: number) => Promise<void>;
};

export default function TaskCard({ task, canEdit, onSaveProgress }: TaskCardProps) {
  const nav = useNavigate();
  const isDone = task?.status === "DONE" || task?.progress === 100;
  const [progress, setProgress] = useState(task?.progress ?? 0);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setProgress(task?.progress ?? 0);
  }, [task?.id, task?.progress]);

  async function saveProgress() {
    if (!onSaveProgress) return;
    setSaving(true);
    setErr("");
    try {
      await onSaveProgress(task.id, progress);
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={`card task-card${isDone ? " task-card--done" : ""}`}>
      <div className="task-card__header">
        <div>
          <div className="task-card__title">{task.title}</div>
          <div className="task-card__meta">{task.project?.name ?? "General Task"}</div>
        </div>
        <button className="btn btn--ghost" onClick={() => nav(`/tasks/${task.id}`)}>
          View
        </button>
      </div>

      <ProgressBar value={task.progress ?? 0} />

      <div className="task-card__assigned">
        {task.assignedUsers?.length ? (
          task.assignedUsers.map((u: any) => (
            <span key={u.id} className="chip">
              {u.name}
            </span>
          ))
        ) : (
          <span className="muted">Unassigned</span>
        )}
      </div>

      {canEdit && (
        <div className="task-card__controls">
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
          />
          <div className="task-card__progress-row">
            <div className="progress-value">{progress}%</div>
            <button className="btn btn--ghost" onClick={saveProgress} disabled={saving}>
              {saving ? "Saving..." : "Save Progress"}
            </button>
          </div>
          {err && <div className="alert">{err}</div>}
        </div>
      )}
    </div>
  );
}
