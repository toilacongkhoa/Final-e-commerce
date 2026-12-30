import { create } from 'zustand';

export const useFeedback = create(() => ({ notice: null, prompt: null }));

export function notify(message) {
  useFeedback.setState({ notice: { message } });
}

export function confirmAction(title, detail, action, accept) {
  useFeedback.setState({ prompt: { title, detail, action, accept }, notice: null });
}
