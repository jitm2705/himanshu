import { useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useOutside } from './ui';
import { todayISO, addDays, daysBetween, fmtDate, toISO } from '../utils';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MAX_DAYS = 366;

const monthStart = (iso) => iso.slice(0, 8) + '01';
const addMonths = (iso, n) => {
  const d = new Date(iso + 'T00:00:00');
  return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1));
};

function presets(today) {
  const thisMonth = monthStart(today);
  const lastMonth = addMonths(thisMonth, -1);
  return [
    { id: 'today', label: 'Today', from: today, to: today },
    { id: '7', label: 'Last 7 days', from: addDays(today, -6), to: today },
    { id: '30', label: 'Last 30 days', from: addDays(today, -29), to: today },
    { id: '90', label: 'Last 90 days', from: addDays(today, -89), to: today },
    { id: 'month', label: 'This month', from: thisMonth, to: today },
    { id: 'lastmonth', label: 'Last month', from: lastMonth, to: addDays(thisMonth, -1) },
  ];
}

function Month({ month, start, end, hover, today, onPick, onHover }) {
  const first = new Date(month + 'T00:00:00');
  const lead = first.getDay();
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  // While choosing the end date, preview the range up to the hovered day
  const rangeEnd = end || (start && hover && hover >= start ? hover : null);

  return (
    <div className="drp-month">
      <div className="drp-weekdays">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="drp-days" onMouseLeave={() => onHover(null)}>
        {Array.from({ length: lead }, (_, i) => <span key={'b' + i} />)}
        {Array.from({ length: count }, (_, i) => {
          const iso = addDays(month, i);
          const disabled = iso > today;
          const isStart = iso === start;
          const isEnd = iso === rangeEnd;
          const inRange = start && rangeEnd && iso > start && iso < rangeEnd;
          const cls = [
            'drp-day',
            isStart && 'start',
            isEnd && 'end',
            inRange && 'in-range',
            start && rangeEnd && start !== rangeEnd && (isStart || isEnd || inRange) && 'band',
            !end && isEnd && 'preview',
            iso === today && 'today',
          ].filter(Boolean).join(' ');
          return (
            <button key={iso} type="button" className={cls} disabled={disabled}
              aria-label={fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              aria-pressed={isStart || isEnd}
              onClick={() => onPick(iso)} onMouseEnter={() => onHover(iso)}>
              <span>{i + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * value: { from, to, preset }  →  onChange({ from, to, preset })
 */
export default function DateRangePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(value.from);
  const [end, setEnd] = useState(value.to);
  const [hover, setHover] = useState(null);
  const [view, setView] = useState(addMonths(monthStart(value.to), -1)); // left month
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false), open);

  const today = todayISO();
  const list = presets(today);

  const openPicker = () => {
    setStart(value.from);
    setEnd(value.to);
    setView(addMonths(monthStart(value.to), -1));
    setOpen((o) => !o);
  };

  const pick = (iso) => {
    if (!start || end) {
      setStart(iso);
      setEnd(null);
    } else if (iso < start) {
      setStart(iso);
    } else {
      setEnd(iso);
    }
  };

  const choosePreset = (p) => {
    setStart(p.from);
    setEnd(p.to);
    setView(addMonths(monthStart(p.to), -1));
  };

  const days = start && end ? daysBetween(start, end) + 1 : 0;
  const tooLong = days > MAX_DAYS;
  const active = list.find((p) => p.from === start && p.to === end);
  const canGoNext = addMonths(view, 1) < monthStart(today);

  const apply = () => {
    const preset = active && ['7', '30', '90'].includes(active.id) ? active.id : 'custom';
    onChange({ from: start, to: end, preset });
    setOpen(false);
  };

  return (
    <div className="menu" ref={ref}>
      <button className="btn-outline" onClick={openPicker} aria-expanded={open} aria-haspopup="dialog">
        <Calendar size={15} /> {fmtDate(value.from)} - {fmtDate(value.to)}
      </button>

      {open && (
        <div className="popover drp" role="dialog" aria-label="Choose date range">
          <div className="drp-presets">
            {list.map((p) => (
              <button key={p.id} type="button" className={`drp-preset ${active?.id === p.id ? 'active' : ''}`} onClick={() => choosePreset(p)}>
                {p.label}
              </button>
            ))}
          </div>

          <div className="drp-main">
            <div className="drp-head">
              <button type="button" className="icon-btn ghost sm" aria-label="Previous month" onClick={() => setView(addMonths(view, -1))}><ChevronLeft size={16} /></button>
              <div className="drp-titles">
                <b className="drp-first">{fmtDate(view, { month: 'long', year: 'numeric' })}</b>
                <b>{fmtDate(addMonths(view, 1), { month: 'long', year: 'numeric' })}</b>
              </div>
              <button type="button" className="icon-btn ghost sm" aria-label="Next month" disabled={!canGoNext} onClick={() => setView(addMonths(view, 1))}><ChevronRight size={16} /></button>
            </div>

            <div className="drp-months">
              {[view, addMonths(view, 1)].map((m, i) => (
                <div key={m} className={i === 0 ? 'drp-first' : ''}>
                  <Month month={m} start={start} end={end} hover={hover} today={today} onPick={pick} onHover={setHover} />
                </div>
              ))}
            </div>

            <div className="drp-foot">
              <div className="drp-summary">
                {start && end ? (
                  <>
                    <b>{fmtDate(start)} – {fmtDate(end)}</b>
                    <span className={tooLong ? 'tone-red' : 'muted'}>{tooLong ? `${days} days · max ${MAX_DAYS}` : `${days} day${days > 1 ? 's' : ''}`}</span>
                  </>
                ) : (
                  <span className="muted">{start ? 'Now pick an end date' : 'Pick a start date'}</span>
                )}
              </div>
              <div className="row gap-sm">
                <button type="button" className="btn-outline" onClick={() => setOpen(false)}>Cancel</button>
                <button type="button" className="btn-primary" disabled={!start || !end || tooLong} onClick={apply}>Apply</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
