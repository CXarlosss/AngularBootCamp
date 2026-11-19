import { useQueryStates, parseAsArrayOf, parseAsString } from 'nuqs';

export function useTaskFilters() {
  return useQueryStates({
    status: parseAsArrayOf(parseAsString).withDefault(['todo', 'in_progress']),
    priority: parseAsArrayOf(parseAsString).withDefault([]),
    q: parseAsString.withDefault(''),
  }, {
    history: 'replace',
    shallow: true,
  });
}
