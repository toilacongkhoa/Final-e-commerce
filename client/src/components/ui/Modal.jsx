export default function Modal({ dialogRef, children, ...props }) {
  function handleBackdrop(event) {
    if (event.target === event.currentTarget) event.currentTarget.close();
  }

  return (
    <dialog ref={dialogRef} onClick={handleBackdrop} {...props}>
      {children}
    </dialog>
  );
}
