import { Observable, forkJoin, map, of } from 'rxjs';

export function combineObservableLists<T>(
  requests: Observable<T[]>[]
): Observable<T[]> {
  return requests.length
    ? forkJoin(requests).pipe(map(items => items.flat()))
    : of([]);
}