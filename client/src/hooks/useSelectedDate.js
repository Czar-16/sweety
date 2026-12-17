import { useSearchParams } from 'react-router-dom';
import { dateError, todayIn } from '@sweety/shared';
import { useAuth } from '../context/auth.js';

export function useSelectedDate() {
  const [params, setParams] = useSearchParams();
  const { account } = useAuth();
  const today = todayIn(account.timeZone);
  const selected = params.get('date');
  const date = dateError(selected, today) ? today : selected;
  function setDate(value) {
    if (!dateError(value, today)) {
      setParams((params) => {
        const updated = new URLSearchParams(params);
        updated.set('date', value);
        return updated;
      });
    }
  }
  return { date, setDate, today };
}
