import { format } from 'date-fns';

export const todayKey = (): string => format(new Date(), 'yyyy-MM-dd');
export const toKey = (d: Date): string => format(d, 'yyyy-MM-dd');
