import Input from "../ui/input.tsx";
import Select from "../ui/select.tsx";
import { useState } from "react";
import { fmt$, fmtP, INST, accStats } from "../../lib/logic.ts";

export default function Risk({ db }) {
  const [accId, setAccId] = useState("");
  const [inst, setInst] = useState("XAUUSD");
  const [size, setSize] = useState(100000);
  const [rp, setRp] = useState(1);
  const [en, setEn] = useState(3570);
  const [st, setSt] = useState(3562);
  const [tg, setTg] = useState(3586);

  const c = INST[inst].c;
  const risk$ = (+size || 0) * (+rp || 0) / 100;
  const dist = Math.abs((+en || 0) - (+st || 0));
  const lots = dist ? risk$ / (dist * c) : 0;
  const dir = (+tg || 0) >= (+en || 0) ? 1 : -1;
  const rr = dist ? Math.abs((+tg || 0) - (+en || 0)) / dist : 0;

  let warn = "";
  if (accId) {
    const a = db.accounts.find(x => x.id == accId);
    if (a) {
      const s = accStats(db, a);
      const dailyLeft = s.dailyLim + Math.min(0, s.today);
      if (risk$ > s.buffer) warn = `Risk exceeds the account buffer (${fmt$(s.buffer)}).`;
      else if (risk$ > dailyLeft) warn = `Risk exceeds today's remaining daily allowance (${fmt$(dailyLeft)}).`;
    }
  }

  return (
    <>
      <h1>Risk Tools</h1>
      <div className="sub">Position sizing and R planning.</div>
      <div className="grid2">
        <div className="card anim-in"><b>Position size calculator</b>
          <div className="fgrid" style={{ marginTop: 12 }}>
            <label>Prop account (prefill)
              <Select value={accId} onChange={e => { setAccId(e.target.value); const a = db.accounts.find(x => x.id == e.target.value); if (a) setSize(a.size); }}>
                <option value="">Manual</option>
                {db.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </label>
            <label>Instrument<Select value={inst} onChange={e => setInst(e.target.value)}>{Object.keys(INST).map(i => <option key={i}>{i}</option>)}</Select></label>
            <label>Account size<Input type="number" value={size} onChange={e => setSize(e.target.value)} /></label>
            <label>Risk %<Input type="number" step="0.1" value={rp} onChange={e => setRp(e.target.value)} /></label>
            <label>Entry<Input type="number" step="any" value={en} onChange={e => setEn(e.target.value)} /></label>
            <label>Stop<Input type="number" step="any" value={st} onChange={e => setSt(e.target.value)} /></label>
            <label>Target<Input type="number" step="any" value={tg} onChange={e => setTg(e.target.value)} /></label>
          </div>
          {warn && <div className="warnbox">{warn}</div>}
          <div style={{ marginTop: 10 }}>
            <div className="kv"><span>Risk amount</span><b className="mono">{fmt$(risk$)}</b></div>
            <div className="kv"><span>Stop distance</span><b className="mono">{dist.toFixed(INST[inst].d)}</b></div>
            <div className="kv"><span>Position size</span><b className="mono">{lots.toFixed(2)} lots</b></div>
            <div className="kv"><span>Reward : risk</span><b className="mono">{rr.toFixed(2)} : 1</b></div>
          </div>
        </div>
        <div className="card anim-in" style={{ "--d": ".07s" }}><b>1R / 2R / 3R planner</b>
          <div style={{ marginTop: 10 }}>
            {[1, 2, 3].map(r => (
              <div className="kv" key={r}><span>{r}R target</span><b className="mono">{fmtP((+en || 0) + dir * dist * r, INST[inst].d)} · {fmt$(risk$ * r)}</b></div>
            ))}
          </div>
          <div className="mut">Targets and profit at each R multiple using the calculator inputs.</div>
        </div>
      </div>
    </>
  );
}
