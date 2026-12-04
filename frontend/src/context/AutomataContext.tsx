import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { api, ApiError } from '../services/api'

export const DEFAULT_TEST_STRINGS = ['dfg', 'dg', 'dffg', 'dfffg', 'gd', 'df', 'fg', 'dd', 'dgg']

/** Theme: remembered between visits (localStorage). */
const useTheme = create<{ dark: boolean; toggle: () => void }>()(
  persist((set) => ({ dark: false, toggle: () => set((s) => ({ dark: !s.dark })) }), { name: 'automata-theme' }),
)

/** Session: "project expression entered" is remembered until the tab closes; test strings live in memory. */
const useSession = create<{
  unlocked: boolean
  unlock: () => void
  lock: () => void
  testStrings: string[]
  setTestStrings: (value: string[]) => void
}>()(
  persist(
    (set) => ({
      unlocked: false,
      unlock: () => set({ unlocked: true }),
      lock: () => set({ unlocked: false }),
      testStrings: DEFAULT_TEST_STRINGS,
      setTestStrings: (testStrings) => set({ testStrings }),
    }),
    { name: 'automata-session', storage: createJSONStorage(() => sessionStorage), partialize: (s) => ({ unlocked: s.unlocked }) },
  ),
)

/** Small toast helper (sonner). */
export const notify = (kind: 'success' | 'error' | 'info', message: string) => toast[kind](message)

/** One hook for the whole app: pipeline result (react-query) + theme + session state. */
export function useAutomata() {
  const query = useQuery({ queryKey: ['automata'], queryFn: api.automata, retry: false, staleTime: Infinity })
  const theme = useTheme()
  const session = useSession()
  return {
    data: query.data ?? null,
    loading: query.isFetching,
    error: (query.error as ApiError | null) ?? null,
    reload: async () => void (await query.refetch()),
    ...session,
    notify,
    dark: theme.dark,
    toggleTheme: theme.toggle,
  }
}
