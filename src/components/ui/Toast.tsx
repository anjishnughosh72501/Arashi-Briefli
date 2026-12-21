interface ToastProps {
  message: string;
  onDismiss: () => void;
  className?: string;
}

export function Toast({ message, onDismiss, className = '' }: ToastProps) {
  return (
    <div className={`status-toast ${className}`.trim()} role="status">
      <span>{message}</span>
      <button
        type="button"
        className="btn btn-sm"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        Dismiss
      </button>
    </div>
  );
}
