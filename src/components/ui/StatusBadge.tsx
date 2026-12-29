import type { BookingStatus, DeliveryStatus } from '../../types/erp';

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  let cls = 'badge-neutral';
  switch (status) {
    case 'પૂછપરછ':
      cls = 'badge-neutral';
      break;
    case 'કોટેશન આપેલ':
      cls = 'badge-gold';
      break;
    case 'બુકિંગ કન્ફર્મ':
      cls = 'badge-maroon';
      break;
    case 'તૈયારી ચાલુ':
      cls = 'badge-amber';
      break;
    case 'સામાન મોકલેલ':
    case 'પ્રસંગ ચાલુ':
      cls = 'badge-info';
      break;
    case 'સામાન પરત આવેલ':
    case 'પૂર્ણ':
      cls = 'badge-green';
      break;
    case 'રદ થયેલ':
      cls = 'badge-danger';
      break;
  }
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  let cls = 'badge-neutral';
  if (status === 'પહોંચી ગયેલ') cls = 'badge-green';
  else if (status === 'રસ્તામાં') cls = 'badge-info';
  else if (status === 'આંશિક પહોંચેલ') cls = 'badge-amber';
  return <span className={`badge ${cls}`}>{status}</span>;
}
