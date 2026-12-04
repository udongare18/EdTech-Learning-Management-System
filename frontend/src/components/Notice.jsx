export default function Notice({ message, type = 'error' }) {
  return message ? <div className={`notice ${type}`} role="status">{message}</div> : null;
}
