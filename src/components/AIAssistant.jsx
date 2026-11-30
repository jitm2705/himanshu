import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Paperclip, Mic, ArrowUp, Trash2 } from 'lucide-react';
import { useStore } from '../store-context';
import { num } from '../utils';

// Answers questions using the store's real data (simple keyword matching — no AI service involved).
function answer(q, state, money, busiestDay) {
  const t = q.toLowerCase();
  const live = state.orders.filter((o) => o.status !== 'Cancelled');
  if (/^(hi|hello|hey)\b/.test(t)) return `Hi ${state.profile.name.split(' ')[0]}! Ask me about sales, orders, products, stock, customers or discounts.`;
  if (/(revenue|sales|profit|earn)/.test(t)) {
    const total = live.reduce((s, o) => s + o.total, 0);
    return `You have ${money(total)} in revenue from ${live.length} orders (cancelled orders excluded). Average order value is ${money(total / (live.length || 1))}.`;
  }
  if (/(stock|inventory)/.test(t)) {
    const low = state.products.filter((p) => p.stock < 20).sort((a, b) => a.stock - b.stock);
    return low.length ? `Low on stock: ${low.map((p) => `${p.name} (${p.stock})`).join(', ')}.` : 'All products have healthy stock levels.';
  }
  if (/(best|top|popular|product)/.test(t)) {
    const top = [...state.products].sort((a, b) => b.sold - a.sold).slice(0, 3);
    return `Your best sellers: ${top.map((p, i) => `${i + 1}. ${p.name} (${num(p.sold)} sold)`).join('; ')}.`;
  }
  if (/(order|pending|ship)/.test(t)) {
    const by = (s) => state.orders.filter((o) => o.status === s).length;
    return `Orders: ${by('Pending')} pending, ${by('Processing')} processing, ${by('Shipped')} shipped, ${by('Delivered')} delivered, ${by('Cancelled')} cancelled.`;
  }
  if (/(customer|client|buyer)/.test(t)) {
    const spend = {};
    live.forEach((o) => { spend[o.customerId] = (spend[o.customerId] || 0) + o.total; });
    const [topId, topAmt] = Object.entries(spend).sort((a, b) => b[1] - a[1])[0] || [];
    const top = state.customers.find((c) => c.id === topId);
    return `You have ${state.customers.length} customers.${top ? ` Top spender is ${top.name} with ${money(topAmt)}.` : ''}`;
  }
  if (/(discount|coupon|code|promo)/.test(t)) {
    const act = state.discounts.filter((d) => d.active);
    return act.length ? `Active codes: ${act.map((d) => `${d.code} (${d.percent}% off)`).join(', ')}.` : 'No discount codes are active right now.';
  }
  if (/(invoice|unpaid|overdue|payment)/.test(t)) {
    const unpaid = state.invoices.filter((i) => !i.paid);
    return `${unpaid.length} invoices are unpaid, totalling ${money(unpaid.reduce((s, i) => s + i.amount, 0))}.`;
  }
  if (/(day|active|busy|traffic)/.test(t)) return `${busiestDay.label} is your busiest day with ${num(busiestDay.value)} visitors in the selected period.`;
  return 'I can answer questions about revenue, orders, best products, stock, customers, invoices, discounts and your busiest day. Try “What is low on stock?”';
}

export default function AIAssistant({ busiestDay }) {
  const { state, money, toast } = useStore();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [big, setBig] = useState(false);
  const [listening, setListening] = useState(false);
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const recRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs]);
  useEffect(() => () => recRef.current?.abort(), []);
  useEffect(() => {
    if (!big) return;
    const onKey = (e) => e.key === 'Escape' && setBig(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [big]);

  const ask = (q) => {
    setMsgs((m) => [...m, { from: 'me', text: q }]);
    setTimeout(() => setMsgs((m) => [...m, { from: 'bot', text: answer(q, state, money, busiestDay) }]), 450);
  };

  const send = (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setText('');
    ask(q);
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsgs((m) => [...m, { from: 'me', text: `📎 ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)` }]);
    setTimeout(() => setMsgs((m) => [...m, { from: 'bot', text: `Got “${f.name}”. Reading files isn’t supported in this demo yet, but I can answer questions about your store data.` }]), 450);
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast('Voice input isn’t supported in this browser. Try Chrome or Edge.', { kind: 'error' });
      return;
    }
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.onresult = (e) => setText(Array.from(e.results).map((r) => r[0].transcript).join(''));
    rec.onerror = (e) => toast(e.error === 'not-allowed' ? 'Microphone permission was blocked.' : `Voice input error: ${e.error}`, { kind: 'error' });
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const suggestions = ['What is low on stock?', 'Show my revenue', 'Best products?'];

  return (
    <>
    {big && (
      <>
        {/* Placeholder keeps the dashboard layout still while the chat is open full-size */}
        <div className="card ai-placeholder">
          <h3>AI Assistant</h3>
          <button className="btn-soft" onClick={() => setBig(false)}>Opened in full view · Close</button>
        </div>
        <div className="overlay show ai-overlay" onClick={() => setBig(false)} />
      </>
    )}
    <div className={`card ai ${big ? 'ai-full' : ''}`} role={big ? 'dialog' : undefined} aria-modal={big || undefined} aria-label="AI Assistant">
      <div className="card-head">
        <h3>AI Assistant</h3>
        <div className="row">
          {msgs.length > 0 && (
            <button className="icon-btn ghost sm" aria-label="Clear chat" title="Clear chat" onClick={() => setMsgs([])}><Trash2 size={14} /></button>
          )}
          <button className="icon-btn ghost sm" aria-label={big ? 'Exit full view' : 'Open full view'} title={big ? 'Exit full view (Esc)' : 'Open full view'} onClick={() => setBig((v) => !v)}>
            {big ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {msgs.length === 0 ? (
        <div className="orb-wrap">
          <div className={`orb ${listening ? 'listening' : ''}`} />
          <div className="suggest">
            {suggestions.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}
          </div>
        </div>
      ) : (
        <div className="chat" ref={listRef}>
          {msgs.map((m, i) => <div key={i} className={`msg ${m.from}`}>{m.text}</div>)}
        </div>
      )}

      <form className="ask" onSubmit={send}>
        <input ref={fileRef} type="file" hidden onChange={onFile} />
        <button type="button" className="icon-btn ghost sm" aria-label="Attach a file" title="Attach a file" onClick={() => fileRef.current.click()}><Paperclip size={15} /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? 'Listening…' : 'Ask me anything...'} aria-label="Ask the assistant" />
        <button type="button" className={`icon-btn ghost sm ${listening ? 'rec' : ''}`} aria-label={listening ? 'Stop voice input' : 'Voice input'} title="Voice input" onClick={toggleMic}><Mic size={15} /></button>
        <button type="submit" className="send" aria-label="Send" disabled={!text.trim()}><ArrowUp size={15} /></button>
      </form>
    </div>
    </>
  );
}
