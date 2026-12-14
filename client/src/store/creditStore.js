import { create } from 'zustand';

export const useCreditStore = create((set) => ({
  credits: 0,
  plan: 'free',
  setCredits: (credits, plan) =>
    set((state) => ({
      credits: typeof credits === 'number' ? credits : state.credits,
      plan: plan || state.plan,
    })),
}));
