/** Shows an error, and has it read out. */
export function ErrorText({ children }: { children?: string }) {
  return (
    <p className="error" role="alert">
      {children}
    </p>
  )
}

/** Stands in for data that isn't there yet, or says why it never came. */
export function Loading({ error }: { error?: string }) {
  return error ? <ErrorText>{error}</ErrorText> : <p className="muted">Loading…</p>
}
