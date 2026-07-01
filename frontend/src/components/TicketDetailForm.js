import { useEffect, useState } from 'react';
import { PRIORITIES } from '../constants';
import ErrorMessage from './ErrorMessage';

export default function TicketDetailForm({
  ticket,
  users = [],
  onSave,
  error,
  errorDetails = [],
  isSubmitting = false,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignedTo, setAssignedTo] = useState('');

  useEffect(() => {
    if (!ticket) return;
    setTitle(ticket.title || '');
    setDescription(ticket.description || '');
    setPriority(ticket.priority || 'Medium');
    setAssignedTo(ticket.assignedTo || '');
  }, [ticket]);

  async function handleSubmit(e) {
    e.preventDefault();
    await onSave({
      title: title.trim(),
      description: description.trim(),
      priority,
      assignedTo: assignedTo || null,
    });
  }

  return (
    <form className="ticket-form ticket-detail-form" onSubmit={handleSubmit}>
      <h3>Edit ticket</h3>
      <ErrorMessage message={error} details={errorDetails} />

      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={255}
          disabled={isSubmitting}
        />
      </label>

      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          required
          disabled={isSubmitting}
        />
      </label>

      <div className="form-row">
        <label>
          Priority
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            disabled={isSubmitting}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label>
          Assignee
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            disabled={isSubmitting}
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}
