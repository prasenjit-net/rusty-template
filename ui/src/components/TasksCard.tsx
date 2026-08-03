// The example REST service end to end: list/create/toggle/delete against
// /api/tasks. Submitting an empty title intentionally reaches the server,
// which rejects it with a 400 — demonstrating the error-bubble pipeline.
import { useEffect, useState, type FormEvent } from "react";
import { useToast } from "../context/ToastContext";
import { api, type Task } from "../lib/api";
import { IconCheck, IconPlus, IconTrash } from "../icons";

export default function TasksCard() {
  const { push, notifyError } = useToast();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listTasks().then(setTasks).catch(notifyError);
  }, [notifyError]);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const task = await api.createTask(title);
      setTasks((current) => [task, ...(current ?? [])]);
      setTitle("");
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (id: number) => {
    try {
      const updated = await api.toggleTask(id);
      setTasks((current) =>
        (current ?? []).map((task) => (task.id === id ? updated : task)),
      );
    } catch (error) {
      notifyError(error);
    }
  };

  const remove = async (id: number) => {
    try {
      await api.deleteTask(id);
      setTasks((current) => (current ?? []).filter((task) => task.id !== id));
      push("info", "Task deleted");
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <section className="card">
      <div className="card-head">
        <h2>Tasks</h2>
        <span className="card-hint">example REST service</span>
      </div>
      <form className="mb-3 flex gap-2" onSubmit={add}>
        <input
          className="input"
          placeholder="Add a task… (submit empty for a validation error)"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button className="btn btn-primary" disabled={busy} type="submit">
          <IconPlus size={16} /> Add
        </button>
      </form>
      {tasks === null ? (
        <div className="flex flex-col gap-3 py-2">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : tasks.length === 0 ? (
        <p className="py-2 text-[0.86rem] text-ink-faint">No tasks yet — add one above.</p>
      ) : (
        <ul className="flex flex-col">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex items-center gap-2.5 border-b border-line px-0.5 py-2 last:border-b-0"
            >
              <button
                className={`inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border-[1.5px] transition-colors ${
                  task.done
                    ? "border-accent bg-accent text-on-accent"
                    : "border-line-strong text-transparent hover:border-accent"
                }`}
                onClick={() => toggle(task.id)}
                aria-label={task.done ? "Reopen task" : "Complete task"}
              >
                {task.done ? <IconCheck size={13} /> : null}
              </button>
              <span
                className={`min-w-0 flex-1 text-[0.9rem] break-words ${
                  task.done ? "text-ink-faint line-through" : ""
                }`}
              >
                {task.title}
              </span>
              <button
                className="icon-btn danger"
                onClick={() => remove(task.id)}
                aria-label="Delete task"
              >
                <IconTrash size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
