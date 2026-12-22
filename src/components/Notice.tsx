interface Props {
  message: string;
  onDismiss: () => void;
}

export function Notice({ message, onDismiss }: Props) {
  return (
    <button className="notice" onClick={onDismiss}>
      {message}
    </button>
  );
}
