import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorMessage from './ErrorMessage';

export default function CommentSection({ ticketId, comments: initialComments = [] }) {
  const [comments, setComments] = useState(initialComments);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setComments(initialComments);
  }, [ticketId, initialComments]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError('Comment cannot be empty');
      setErrorDetails([]);
      return;
    }

    setError('');
    setErrorDetails([]);
    setSubmitting(true);
    try {
      const comment = await api.addComment(ticketId, trimmed);
      setComments((prev) => [...prev, comment]);
      setMessage('');
    } catch (err) {
      setError(err.message || 'Failed to post comment');
      setErrorDetails(err.details || []);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel comments-section">
      <h3>Comments ({comments.length})</h3>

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
              <p className="comment-body">{comment.message}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="comment-form">
        <h4>Add comment</h4>
        <ErrorMessage message={error} details={errorDetails} />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a comment..."
          rows={3}
          disabled={submitting}
        />
        <button type="submit" disabled={submitting || !message.trim()}>
          {submitting ? 'Posting...' : 'Post comment'}
        </button>
      </form>
    </div>
  );
}
