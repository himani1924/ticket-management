import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PRIORITIES } from '../constants';
import ErrorMessage from './ErrorMessage';

export default function TicketForm({
  initial = {},
  users = [],
  onSubmit,
  submitLabel = 'Save',
  error,
  errorDetails = [],
  isSubmitting = false,
  cancelTo = '/',
}) {
  const [title, setTitle] = useState(initial.title || '');
  const [description, setDescription] = useState(initial.description || '');
  const [priority, setPriority] = useState(initial.priority || 'Medium');
  const [assignedTo, setAssignedTo] = useState(initial.assignedTo || '');

  async function handleSubmit(e) {
    e.preventDefault();
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      assignedTo: assignedTo || null,
    });
  }

  return (
    <form className="ticket-form panel" onSubmit={handleSubmit}>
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

      <div className="form-actions">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
        <Link to={cancelTo} className="button-link">
          Cancel
        </Link>
      </div>
    </form>
  );
}
