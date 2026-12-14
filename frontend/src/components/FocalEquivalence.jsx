import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function FocalEquivalence({ preset }) {
  const [mode, setMode] = useState('find_payment');
  const [focalDate, setFocalDate] = useState('0');
  const [unknownPaymentTime, setUnknownPaymentTime] = useState('6');
  const [ratePercent, setRatePercent] = useState('24');
  const [rateUnit, setRateUnit] = useState('anual');
  const [timeUnit, setTimeUnit] = useState('mensual');
  const [obligations, setObligations] = useState([
    { label: 'Obligación 1', amount: '21000', time: '6' },
    { label: 'Obligación 2', amount: '30000', time: '12' },
  ]);
  const [knownPayments, setKnownPayments] = useState([]);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!preset) return;
    setMode(preset.mode || 'find_payment');
    setFocalDate(String(preset.focalDate ?? 0));
    setUnknownPaymentTime(String(preset.unknownPaymentTime ?? 0));
    setRatePercent(String(preset.ratePercent ?? 24));
    setRateUnit(preset.rateUnit || 'anual');
    setTimeUnit(preset.timeUnit || 'mensual');
    setObligations(
      (preset.obligations || []).map((o) => ({
        label: o.label || '',
        amount: String(o.amount),
        time: String(o.time),
      }))
    );
    setKnownPayments(
      (preset.knownPayments || []).map((p) => ({
        label: p.label || '',
        amount: String(p.amount),
        time: String(p.time),
      }))
    );
    runSolve(preset);
  }, [preset]);

  async function runSolve(customPayload) {
    setError('');
    setLoading(true);
    try {
      const payload = customPayload || {
        mode,
        focalDate: Number(focalDate),
        unknownPaymentTime: Number(unknownPaymentTime),
        ratePercent: Number(ratePercent),
        rateUnit,
        timeUnit,
        obligations: obligations.map((o) => ({
          label: o.label,
          amount: Number(o.amount),
          time: Number(o.time),
        })),
        knownPayments: knownPayments.map((p) => ({
          label: p.label,
          amount: Number(p.amount),
          time: Number(p.time),
        })),
      };
      const data = await api.solveFocalDate(payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function addRow(setter, prefix) {
    setter((prev) => [...prev, { label: `${prefix} ${prev.length + 1}`, amount: '1000', time: '0' }]);
  }

  function updateRow(setter, idx, field, val) {
    setter((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  }

  function removeRow(setter, idx) {
    setter((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <div className="workspace-grid">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          runSolve();
        }}
      >
        <h2>Ecuación de valor con fecha focal</h2>

        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label>Objetivo</label>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${mode === 'find_payment' ? 'active' : ''}`}
              onClick={() => setMode('find_payment')}
            >
              Hallar pago único (X)
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'find_rate' ? 'active' : ''}`}
              onClick={() => setMode('find_rate')}
            >
              Hallar tasa equivalente (i)
            </button>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Fecha focal (t_f)</label>
            <input
              type="number"
              step="any"
              value={focalDate}
              onChange={(e) => setFocalDate(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Unidad del eje de tiempo</label>
            <select value={timeUnit} onChange={(e) => setTimeUnit(e.target.value)}>
              <option value="mensual">Meses</option>
              <option value="anual">Años</option>
              <option value="trimestral">Trimestres</option>
              <option value="semestral">Semestres</option>
            </select>
          </div>

          {mode === 'find_payment' && (
            <>
              <div className="field">
                <label>Tiempo del pago único (t_X)</label>
                <input
                  type="number"
                  step="any"
                  value={unknownPaymentTime}
                  onChange={(e) => setUnknownPaymentTime(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Tasa simple (%)</label>
                <input
                  type="number"
                  step="any"
                  value={ratePercent}
                  onChange={(e) => setRatePercent(e.target.value)}
                  required
                />
              </div>
              <div className="field full">
                <label>Unidad de la tasa</label>
                <select value={rateUnit} onChange={(e) => setRateUnit(e.target.value)}>
                  <option value="anual">Anual</option>
                  <option value="semestral">Semestral</option>
                  <option value="trimestral">Trimestral</option>
                  <option value="mensual">Mensual</option>
                </select>
              </div>
            </>
          )}
        </div>

        <h3>{mode === 'find_payment' ? 'Obligaciones originales (Deudas)' : 'Montos Lado A'}</h3>
        {obligations.map((row, idx) => (
          <div className="row-inline" key={`ob-${idx}`}>
            <input
              type="text"
              placeholder="Etiqueta"
              value={row.label}
              onChange={(e) => updateRow(setObligations, idx, 'label', e.target.value)}
            />
            <input
              type="number"
              step="any"
              placeholder="Monto $"
              value={row.amount}
              onChange={(e) => updateRow(setObligations, idx, 'amount', e.target.value)}
              required
            />
            <input
              type="number"
              step="any"
              placeholder="t"
              value={row.time}
              onChange={(e) => updateRow(setObligations, idx, 'time', e.target.value)}
              required
            />
            {obligations.length > 1 && (
              <button
                type="button"
                className="btn-ghost-danger"
                onClick={() => removeRow(setObligations, idx)}
              >
                Quitar
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="btn-secondary"
          onClick={() => addRow(setObligations, 'Obligación')}
        >
          + Agregar monto A
        </button>

        <h3>{mode === 'find_payment' ? 'Pagos conocidos (opcional)' : 'Montos Lado B'}</h3>
        {knownPayments.map((row, idx) => (
          <div className="row-inline" key={`pay-${idx}`}>
            <input
              type="text"
              placeholder="Etiqueta"
              value={row.label}
              onChange={(e) => updateRow(setKnownPayments, idx, 'label', e.target.value)}
            />
            <input
              type="number"
              step="any"
              placeholder="Monto $"
              value={row.amount}
              onChange={(e) => updateRow(setKnownPayments, idx, 'amount', e.target.value)}
              required
            />
            <input
              type="number"
              step="any"
              placeholder="t"
              value={row.time}
              onChange={(e) => updateRow(setKnownPayments, idx, 'time', e.target.value)}
              required
            />
            <button
              type="button"
              className="btn-ghost-danger"
              onClick={() => removeRow(setKnownPayments, idx)}
            >
              Quitar
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn-secondary"
          onClick={() => addRow(setKnownPayments, mode === 'find_payment' ? 'Pago' : 'Monto B')}
        >
          + Agregar monto B
        </button>

        <div style={{ marginTop: '1rem' }}>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Resolviendo...' : 'Resolver ecuación de valor'}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
      </form>

      <div className="card">
        <h2>Solución en fecha focal</h2>
        {!result ? (
          <p className="muted">
            Traslada cada obligación y pago a la fecha focal usando <code>M·(1+i·Δt)</code> hacia el futuro o <code>M/(1+i·Δt)</code> hacia el presente.
          </p>
        ) : (
          <>
            <div className="kpi-grid">
              {result.mode === 'find_payment' ? (
                <>
                  <div className="kpi highlight">
                    <div className="kpi-label">Pago único (X)</div>
                    <div className="kpi-value">${result.unknownPayment.toLocaleString('es-BO')}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Deudas en t_f = {result.focalDate}</div>
                    <div className="kpi-value">${result.totalObligationsAtFocal.toLocaleString('es-BO')}</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="kpi highlight">
                    <div className="kpi-label">Tasa ({result.timeUnit})</div>
                    <div className="kpi-value">{result.rateInTimeUnitPercent}%</div>
                  </div>
                  <div className="kpi highlight">
                    <div className="kpi-label">Tasa anual equiv.</div>
                    <div className="kpi-value">{result.annualRatePercent}%</div>
                  </div>
                </>
              )}
            </div>

            <h3>Pasos</h3>
            <ol className="steps-list">
              {result.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>

            <h3>Detalle de traslados a t_f = {result.focalDate}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th>Original</th>
                    <th>t</th>
                    <th>Factor</th>
                    <th>Valor en t_f</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(result.obligations || []), ...(result.knownPayments || [])].map((row, idx) => (
                    <tr key={idx}>
                      <td>{row.label}</td>
                      <td>${row.amount.toLocaleString('es-BO')}</td>
                      <td>{row.time}</td>
                      <td>{row.factor} ({row.direction})</td>
                      <td><strong>${row.valueAtFocal.toLocaleString('es-BO')}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
