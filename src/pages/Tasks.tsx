import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import TaskCard from "../components/TaskCard";
import { useAuth } from "../contexts/AuthContext";

type Task = {
  id: number;
  title: string;
  description?: string;
  status?: string;
  progress?: number;
  assignedUsers?: { id: number; name: string }[];
  project?: { id: number; name: string; owner?: { id: number } };
  group?: { id: number; name: string };
};

type User = { id: number; name: string; role?: string };
type Project = { id: number; name: string; isActive?: boolean; owner?: { id: number } };
type TaskGroup = { id: number; name: string; project: { id: number; name: string } };

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [groupsByProject, setGroupsByProject] = useState<Record<number, TaskGroup[]>>({});
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState<string>("");
  const [groupId, setGroupId] = useState<string>("");
  const [assigneeIds, setAssigneeIds] = useState<number[]>([]);
  const [groupProjectId, setGroupProjectId] = useState<string>("");
  const [groupName, setGroupName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setErr("");
    try {
      const [tasksRes, usersRes, projectsRes] = await Promise.all([
        api.get("/tasks"),
        api.get("/users"),
        api.get("/projects"),
      ]);
      const projectList: Project[] = projectsRes.data.filter((p: Project) => p.isActive !== false);
      setTasks(tasksRes.data);
      setUsers(usersRes.data);
      setProjects(projectList);

      if (projectList.length) {
        const groupResults = await Promise.all(
          projectList.map((p) => api.get(`/projects/${p.id}/groups`)),
        );
        const nextGroups: Record<number, TaskGroup[]> = {};
        projectList.forEach((p, idx) => {
          nextGroups[p.id] = groupResults[idx].data;
        });
        setGroupsByProject(nextGroups);
      } else {
        setGroupsByProject({});
      }
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Load failed");
    }
  }

  async function createTask() {
    if (!title.trim()) return;
    if (!projectId) {
      setErr("Select a project for the task.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await api.post("/tasks", {
        title,
        description,
        projectId: Number(projectId),
        groupId: groupId ? Number(groupId) : undefined,
        assignedUserIds: assigneeIds,
      });
      setTitle("");
      setDescription("");
      setProjectId("");
      setGroupId("");
      setAssigneeIds([]);
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function createGroup() {
    if (!groupProjectId || !groupName.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await api.post(`/projects/${groupProjectId}/groups`, { name: groupName });
      setGroupName("");
      await load();
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveTaskProgress(taskId: number, progress: number) {
    await api.put(`/tasks/${taskId}/progress`, { progress });
    await load();
  }

  useEffect(() => {
    load();
  }, [user?.id]);

  const visibleTasks = useMemo(() => tasks, [tasks]);

  const { tasksByProject, ungrouped } = useMemo(() => {
    const map = new Map<number, Task[]>();
    const noProject: Task[] = [];
    visibleTasks.forEach((task) => {
      const pid = task.project?.id;
      if (!pid) {
        noProject.push(task);
        return;
      }
      const existing = map.get(pid);
      if (existing) existing.push(task);
      else map.set(pid, [task]);
    });
    return { tasksByProject: map, ungrouped: noProject };
  }, [visibleTasks]);

  const selectedGroups = projectId ? groupsByProject[Number(projectId)] ?? [] : [];
  const hasOwnedProjects = projects.some((p) => p.owner?.id === user?.id);

  function canEditTask(task: Task) {
    if (!user?.id) return false;
    const isOwner = task.project?.owner?.id === user.id;
    if (isOwner) return true;
    return task.assignedUsers?.some((u) => u.id === user.id);
  }

  function isDone(task: Task) {
    return task.status === "DONE" || task.progress === 100;
  }

  function sortTasks(list: Task[]) {
    return [...list].sort((a, b) => {
      const aDone = isDone(a);
      const bDone = isDone(b);
      if (aDone === bDone) return 0;
      return aDone ? 1 : -1;
    });
  }

  return (
    <div className="page-grid">
      <section className="card">
        <div className="card__header">
          <div>
            <h2>{hasOwnedProjects ? "Task Management" : "My Tasks"}</h2>
            <p className="muted">
              {hasOwnedProjects
                ? "Create tasks for projects you own, assign members, and keep progress up to date."
                : "Focus on assigned tasks and keep progress up to date."}
            </p>
          </div>
        </div>
        {err && <div className="alert">{err}</div>}

        {hasOwnedProjects && (
          <>
            <div className="form-grid">
              <div>
                <label className="form__label">Task title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Design API contract" />
              </div>
              <div>
                <label className="form__label">Description</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short scope" />
              </div>
              <div>
                <label className="form__label">Project</label>
                <select
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value);
                    setGroupId("");
                  }}
                >
                  <option value="">Select project</option>
                  {projects
                    .filter((p) => p.owner?.id === user?.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="form__label">Group</label>
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  disabled={!projectId}
                >
                  <option value="">Ungrouped</option>
                  {selectedGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form__label">Assign users</label>
                <select
                  multiple
                  value={assigneeIds.map(String)}
                  onChange={(e) =>
                    setAssigneeIds(Array.from(e.target.selectedOptions, (opt) => Number(opt.value)))
                  }
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn" onClick={createTask} disabled={busy}>
                {busy ? "Creating..." : "Create Task"}
              </button>
            </div>

            <div className="form-grid">
              <h3>Task Groups</h3>
              <div>
                <label className="form__label">Project</label>
                <select value={groupProjectId} onChange={(e) => setGroupProjectId(e.target.value)}>
                  <option value="">Select project</option>
                  {projects
                    .filter((p) => p.owner?.id === user?.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="form__label">Group name</label>
                <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Backlog" />
              </div>
              <button className="btn btn--ghost" onClick={createGroup} disabled={busy}>
                {busy ? "Creating..." : "Create Group"}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <div className="card__header">
          <h3>Projects & Groups</h3>
          <button className="btn btn--ghost" onClick={load}>
            Refresh
          </button>
        </div>
        <div className="project-stack">
          {projects.map((project) => {
            const projectTasks = tasksByProject.get(project.id) ?? [];
            const groups = groupsByProject[project.id] ?? [];
            const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
            const grouped = new Map<number, Task[]>();
            const ungroupedTasks: Task[] = [];

            projectTasks.forEach((task) => {
              const gid = task.group?.id;
              if (!gid) {
                ungroupedTasks.push(task);
                return;
              }
              const bucket = grouped.get(gid);
              if (bucket) bucket.push(task);
              else grouped.set(gid, [task]);
            });

            const groupCards: { id: number | string; name: string; tasks: Task[] }[] = groups.map((g) => ({
              id: g.id,
              name: g.name,
              tasks: grouped.get(g.id) ?? [],
            }));

            grouped.forEach((value, gid) => {
              if (!groupNameById.has(gid)) {
                groupCards.push({ id: gid, name: `Group ${gid}`, tasks: value });
              }
            });

            if (ungroupedTasks.length) {
              groupCards.push({ id: "ungrouped", name: "Ungrouped", tasks: ungroupedTasks });
            }

            return (
              <div key={project.id} className="card card--ghost project-card">
                <div className="card__header">
                  <div>
                    <h4>{project.name}</h4>
                    <p className="muted">Tasks are grouped inside this project.</p>
                  </div>
                  <span className="badge badge--muted">{projectTasks.length} tasks</span>
                </div>
                <div className="group-grid">
                  {groupCards.map((group) => (
                    <div key={group.id} className="card group-card">
                      <div className="group-card__header">
                        <div className="card__title">{group.name}</div>
                        <span className="badge badge--muted">{group.tasks.length}</span>
                      </div>
                      <div className="card-grid">
                        {sortTasks(group.tasks).map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            canEdit={canEditTask(task)}
                            onSaveProgress={saveTaskProgress}
                          />
                        ))}
                        {!group.tasks.length && <p className="muted">No tasks in this group.</p>}
                      </div>
                    </div>
                  ))}
                  {!groupCards.length && <p className="muted">No groups yet. Create one above.</p>}
                </div>
              </div>
            );
          })}
          {!projects.length && <p className="muted">No projects yet. Create one to get started.</p>}
          {!!ungrouped.length && (
            <div className="card card--ghost project-card">
              <div className="card__header">
                <div>
                  <h4>Unassigned Tasks</h4>
                  <p className="muted">These tasks are missing a project.</p>
                </div>
              </div>
              <div className="card-grid">
                {sortTasks(ungrouped).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    canEdit={canEditTask(task)}
                    onSaveProgress={saveTaskProgress}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
