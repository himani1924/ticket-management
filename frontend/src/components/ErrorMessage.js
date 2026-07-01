export default function ErrorMessage({ message, details = [] }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <p className="error-banner__message">{message}</p>
      {details.length > 0 && (
        <ul className="error-banner__details">
          {details.map((d) => (
            <li key={`${d.field}-${d.message}`}>
              {d.field ? `${d.field}: ` : ''}
              {d.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
