import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function DateInterestCalc({ preset }) {
  const [principal, setPrincipal] = useState('80000');
  const [ratePercent, setRatePercent] = useState('18');
  const [rateUnit, setRateUnit] = useState('anual');
  const [startDate, setStartDate] = useState('2026-03-20');
  const [endDate, setEndDate] = useState('2026-04-15');
  const [daysPerYear, setDaysPerYear] = useState(360);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!preset) return;
    setPrincipal(String(preset.principal ?? 80000));
    setRatePercent(String(preset.ratePercent ?? 18));
    setRateUnit(preset.rateUnit || 'anual');
    setStartDate(preset.startDate || '2026-03-20');
    setEndDate(preset.endDate || '2026-04-15');
    setDaysPerYear(preset.daysPerYear || 360);
    runCalc(preset);
  }, [preset]);

  async function runCalc(customPayload) {
    setError('');
    setLoading(true);
    try {
      const payload = customPayload || {
        principal: Number(principal),
        ratePercent: Number(ratePercent),
        rateUnit,
        startDate,
        endDate,
        daysPerYear: Number(daysPerYear),
      };
      const data = await api.calculateByDates(payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runCalc();
  }

  return (
    <div className="workspace-grid">
      <form className="card" onSubmit={handleSubmit}>
        <h2>Interés simple por fechas reales</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Calcula los días exactos entre fecha de apertura y cancelación (como el Ejercicio 12 de clase).
        </p>

        <div className="form-grid">
          <div className="field">
            <label>Capital (P)</label>
            <input
              type="number"
              step="any"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Tasa (%)</label>
            <input
              type="number"
              step="any"
              value={ratePercent}
              onChange={(e) => setRatePercent(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Unidad de la tasa</label>
            <select value={rateUnit} onChange={(e) => setRateUnit(e.target.value)}>
              <option value="anual">Anual</option>
              <option value="semestral">Semestral</option>
              <option value="trimestral">Trimestral</option>
              <option value="mensual">Mensual</option>
            </select>
          </div>
          <div className="field">
            <label>Base del año</label>
            <select value={daysPerYear} onChange={(e) => setDaysPerYear(Number(e.target.value))}>
              <option value={360}>360 días (Comercial / Ordinario)</option>
              <option value={365}>365 días (Calendario / Exacto)</option>
            </select>
          </div>
          <div className="field">
            <label>Fecha de inicio / apertura</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Fecha final / cancelación</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Calculando...' : 'Calcular por fechas'}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
      </form>

      <div className="card">
        <h2>Resultado por días</h2>
        {!result ? (
          <p className="muted">Ingresa las fechas para calcular los días calendario e interés generado.</p>
        ) : (
          <>
            <div className="kpi-grid">
              <div className="kpi highlight">
                <div className="kpi-label">Días exactos</div>
                <div className="kpi-value">{result.days} días</div>
              </div>
              <div className="kpi highlight">
                <div className="kpi-label">Interés (I)</div>
                <div className="kpi-value">${result.interest.toLocaleString('es-BO')}</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">Monto Final (F)</div>
                <div className="kpi-value">${result.futureAmount.toLocaleString('es-BO')}</div>
              </div>
            </div>

            <h3>Desarrollo</h3>
            <ol className="steps-list">
              {result.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
