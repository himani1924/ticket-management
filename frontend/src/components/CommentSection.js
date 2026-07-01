import { useState } from 'react';
import { api } from '../api/client';

export default function CommentSection({ ticketId, comments: initialComments = [], onCommentAdded }) {
  const [comments, setComments] = useState(initialComments);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const comment = await api.addComment(ticketId, message);
      setComments((prev) => [...prev, comment]);
      setMessage('');
      onCommentAdded?.(comment);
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
        {error && <div className="error-banner">{error}</div>}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Add a comment..."
          rows={3}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post comment'}
        </button>
      </form>
    </div>
  );
}
