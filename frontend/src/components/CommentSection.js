import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorMessage from './ErrorMessage';

export default function CommentSection({ ticketId, comments: initialComments = [] }) {
  const [comments, setComments] = useState(initialComments);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setComments(initialComments);
  }, [ticketId, initialComments]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const comment = await api.addComment(ticketId, message.trim());
      setComments((prev) => [...prev, comment]);
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel comments-section">
      <h3>Comments</h3>
      {comments.length === 0 ? (
        <p className="muted">No comments yet.</p>
      ) : (
        <ul className="comment-list">
          {comments.map((comment) => (
            <li key={comment.id}>
              <div className="comment-meta">
                <strong>{comment.createdByUser?.name || 'Unknown'}</strong>
                <span>{new Date(comment.createdAt).toLocaleString()}</span>
              </div>
              <p>{comment.message}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="comment-form">
        <ErrorMessage message={error} />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a comment..."
          rows={3}
          required
          disabled={submitting}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post comment'}
        </button>
      </form>
    </div>
  );
}
