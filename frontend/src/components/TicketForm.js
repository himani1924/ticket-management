import { useState } from 'react';
import { PRIORITIES } from '../constants';

export default function TicketForm({
  initial = {},
  users = [],
  onSubmit,
  submitLabel = 'Save',
  error,
}) {
  const [title, setTitle] = useState(initial.title || '');
  const [description, setDescription] = useState(initial.description || '');
  const [priority, setPriority] = useState(initial.priority || 'Medium');
  const [assignedTo, setAssignedTo] = useState(initial.assignedTo || '');

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({
      title,
      description,
      priority,
      assignedTo: assignedTo || null,
    });
  }

  return (
    <form className="ticket-form panel" onSubmit={handleSubmit}>
      {error && <div className="error-banner">{error}</div>}

      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>

      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          required
        />
      </label>

      <label>
        Priority
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>

      <label>
        Assignee
        <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
          <option value="">Unassigned</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </label>

      <button type="submit">{submitLabel}</button>
    </form>
  );
}
