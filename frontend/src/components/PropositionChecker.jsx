import { useEffect, useState } from 'react';
import { api } from '../services/api';

const DEFAULT_PROPS = [
  { id: 'a', kind: 'equivalence', label: '(a) $98 ahora = $105,60 en un año', amountA: '98', timeA: '0', amountB: '105.6', timeB: '1' },
  { id: 'b', kind: 'equivalence', label: '(b) $200 de hace un año = $205 ahora', amountA: '200', timeA: '-1', amountB: '205', timeB: '0' },
  { id: 'c', kind: 'equivalence', label: '(c) $3 000 ahora = $3 150 en un año', amountA: '3000', timeA: '0', amountB: '3150', timeB: '1' },
];

export default function PropositionChecker({ preset }) {
  const [ratePercent, setRatePercent] = useState('5');
  const [rateUnit, setRateUnit] = useState('anual');
  const [timeUnit, setTimeUnit] = useState('anual');
  const [items, setItems] = useState(DEFAULT_PROPS);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!preset) return;
    setRatePercent(String(preset.ratePercent ?? 5));
    setRateUnit(preset.rateUnit || 'anual');
    setTimeUnit(preset.timeUnit || 'anual');
    setItems(
      (preset.propositions || []).map((p) => ({
        ...p,
        amountA: p.amountA != null ? String(p.amountA) : '',
        timeA: p.timeA != null ? String(p.timeA) : '0',
        amountB: p.amountB != null ? String(p.amountB) : '',
        timeB: p.timeB != null ? String(p.timeB) : '1',
        principal: p.principal != null ? String(p.principal) : '',
        duration: p.duration != null ? String(p.duration) : '1',
        expectedInterest: p.expectedInterest != null ? String(p.expectedInterest) : '',
      }))
    );
    runVerify(preset);
  }, [preset]);

  async function runVerify(customPayload) {
    setError('');
    setLoading(true);
    try {
      const payload = customPayload || {
        ratePercent: Number(ratePercent),
        rateUnit,
        timeUnit,
        propositions: items.map((p) =>
          p.kind === 'interest'
            ? {
                id: p.id,
                kind: 'interest',
                label: p.label,
                principal: Number(p.principal),
                duration: Number(p.duration),
                expectedInterest: Number(p.expectedInterest),
              }
            : {
                id: p.id,
                kind: 'equivalence',
                label: p.label,
                amountA: Number(p.amountA),
                timeA: Number(p.timeA),
                amountB: Number(p.amountB),
                timeB: Number(p.timeB),
              }
        ),
      };
      const data = await api.verifyPropositions(payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function updateItem(idx, field, value) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  }

  function addEquivalence() {
    setItems((prev) => [
      ...prev,
      {
        id: String.fromCharCode(97 + prev.length),
        kind: 'equivalence',
        label: `Proposición ${prev.length + 1}`,
        amountA: '1000',
        timeA: '0',
        amountB: '1050',
        timeB: '1',
      },
    ]);
  }

  return (
    <div className="workspace-grid">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          runVerify();
        }}
      >
        <h2>Verificador de equivalencias (V / F)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Evalúa si dos montos en distintas fechas son equivalentes bajo interés simple (como el Ejercicio 27).
        </p>

        <div className="form-grid" style={{ marginBottom: '0.85rem' }}>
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
          <div className="field">
            <label>Unidad de tasa y tiempo</label>
            <select
              value={rateUnit}
              onChange={(e) => {
                setRateUnit(e.target.value);
                setTimeUnit(e.target.value);
              }}
            >
              <option value="anual">Anual</option>
              <option value="mensual">Mensual</option>
              <option value="trimestral">Trimestral</option>
            </select>
          </div>
        </div>

        {items.map((item, idx) => (
          <div
            key={idx}
            style={{
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '0.65rem',
              marginBottom: '0.6rem',
              background: 'var(--surface-alt)',
            }}
          >
            <div className="row-inline">
              <input
                type="text"
                value={item.label}
                onChange={(e) => updateItem(idx, 'label', e.target.value)}
              />
              {items.length > 1 && (
                <button
                  type="button"
                  className="btn-ghost-danger"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Quitar
                </button>
              )}
            </div>
            {item.kind === 'interest' ? (
              <div className="row-inline" style={{ marginBottom: 0 }}>
                <input
                  type="number"
                  step="any"
                  placeholder="Capital"
                  value={item.principal}
                  onChange={(e) => updateItem(idx, 'principal', e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Tiempo"
                  value={item.duration}
                  onChange={(e) => updateItem(idx, 'duration', e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Interés prop."
                  value={item.expectedInterest}
                  onChange={(e) => updateItem(idx, 'expectedInterest', e.target.value)}
                />
              </div>
            ) : (
              <div className="row-inline" style={{ marginBottom: 0 }}>
                <input
                  type="number"
                  step="any"
                  placeholder="Monto A"
                  value={item.amountA}
                  onChange={(e) => updateItem(idx, 'amountA', e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="t_A"
                  value={item.timeA}
                  onChange={(e) => updateItem(idx, 'timeA', e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Monto B"
                  value={item.amountB}
                  onChange={(e) => updateItem(idx, 'amountB', e.target.value)}
                />
                <input
                  type="number"
                  step="any"
                  placeholder="t_B"
                  value={item.timeB}
                  onChange={(e) => updateItem(idx, 'timeB', e.target.value)}
                />
              </div>
            )}
          </div>
        ))}

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          <button type="button" className="btn-secondary" onClick={addEquivalence}>
            + Agregar proposición
          </button>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Evaluando...' : 'Verificar proposiciones'}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
      </form>

      <div className="card">
        <h2>Dictamen (Verdadero / Falso)</h2>
        {!result ? (
          <p className="muted">Presiona "Verificar proposiciones" o carga el Ejercicio 27 del libro.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Proposición</th>
                  <th>Estado</th>
                  <th>Valor real</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r) => (
                  <tr key={r.id}>
                    <td>{r.label}</td>
                    <td>
                      <span className={r.isTrue ? 'badge-true' : 'badge-false'}>
                        {r.verdict}
                      </span>
                    </td>
                    <td>${r.calculatedValue.toLocaleString('es-BO')}</td>
                    <td className="muted">{r.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
