import { useEffect, useState } from 'react';
import { api } from '../services/api';

const UNITS = [
  { value: 'anual', label: 'Anual / Años' },
  { value: 'semestral', label: 'Semestral / Semestres' },
  { value: 'cuatrimestral', label: 'Cuatrimestral / Cuatrimestres' },
  { value: 'trimestral', label: 'Trimestral / Trimestres' },
  { value: 'bimestral', label: 'Bimestral / Bimestres' },
  { value: 'mensual', label: 'Mensual / Meses' },
  { value: 'quincenal', label: 'Quincenal / Quincenas' },
  { value: 'semanal', label: 'Semanal / Semanas' },
  { value: 'diario', label: 'Diaria / Días' },
];

const TARGETS = [
  { value: 'I', label: 'Interés (I)' },
  { value: 'F', label: 'Monto Futuro (F)' },
  { value: 'P', label: 'Capital (P)' },
  { value: 'i', label: 'Tasa (i)' },
  { value: 'n', label: 'Tiempo (n)' },
];

function CashFlowDiagram({ result }) {
  if (!result) return null;
  return (
    <div className="svg-box">
      <div className="muted" style={{ marginBottom: '0.35rem', fontWeight: 600 }}>
        Diagrama de flujo de caja (estilo M. Sc. Emir Vargas)
      </div>
      <svg viewBox="0 0 460 155" width="100%" height="155" role="img" aria-label="Diagrama de flujo de caja">
        {/* Eje horizontal */}
        <line x1="55" y1="82" x2="405" y2="82" stroke="#334155" strokeWidth="2" />
        {/* P hacia abajo en t=0 */}
        <line x1="85" y1="82" x2="85" y2="132" stroke="#b91c1c" strokeWidth="2.5" />
        <polygon points="85,138 79,127 91,127" fill="#b91c1c" />
        <text x="85" y="150" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b91c1c">
          P = ${result.principal.toLocaleString('es-BO')}
        </text>
        <text x="85" y="72" textAnchor="middle" fontSize="11" fill="#475569">0</text>

        {/* Etiqueta tasa y tiempo */}
        <text x="245" y="64" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#1e3a8a">
          i = {result.ratePercent}% ({result.rateUnit}) · n = {result.timeValue} ({result.timeUnit})
        </text>
        <text x="245" y="99" textAnchor="middle" fontSize="11" fill="#0f766e">
          I = ${result.interest.toLocaleString('es-BO')} (+{result.interestPercentOfPrincipal}%)
        </text>

        {/* F hacia arriba en t=n */}
        <line x1="375" y1="82" x2="375" y2="26" stroke="#15803d" strokeWidth="2.5" />
        <polygon points="375,20 369,31 381,31" fill="#15803d" />
        <text x="375" y="14" textAnchor="middle" fontSize="12" fontWeight="700" fill="#15803d">
          F = ${result.futureAmount.toLocaleString('es-BO')}
        </text>
        <text x="375" y="98" textAnchor="middle" fontSize="11" fill="#475569">
          n = {result.timeValue}
        </text>
      </svg>
    </div>
  );
}

export default function BasicCalculator({ preset }) {
  const [target, setTarget] = useState('F');
  const [principal, setPrincipal] = useState('20000');
  const [futureAmount, setFutureAmount] = useState('');
  const [interest, setInterest] = useState('');
  const [multiplier, setMultiplier] = useState('');
  const [ratePercent, setRatePercent] = useState('15');
  const [rateUnit, setRateUnit] = useState('anual');
  const [timeValue, setTimeValue] = useState('1');
  const [timeUnit, setTimeUnit] = useState('anual');
  const [targetRateUnit, setTargetRateUnit] = useState('anual');
  const [targetTimeUnit, setTargetTimeUnit] = useState('anual');
  const [daysPerYear, setDaysPerYear] = useState(360);

  const [knownForP, setKnownForP] = useState('F');
  const [knownForI, setKnownForI] = useState('F');
  const [knownForN, setKnownForN] = useState('I');

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!preset) return;
    setTarget(preset.target || 'F');
    setPrincipal(preset.principal != null ? String(preset.principal) : '1000');
    setFutureAmount(preset.futureAmount != null ? String(preset.futureAmount) : '');
    setInterest(preset.interest != null ? String(preset.interest) : '');
    setMultiplier(preset.multiplier != null ? String(preset.multiplier) : '');
    setRatePercent(preset.ratePercent != null ? String(preset.ratePercent) : '');
    setRateUnit(preset.rateUnit || 'anual');
    setTimeValue(preset.timeValue != null ? String(preset.timeValue) : '');
    setTimeUnit(preset.timeUnit || 'anual');
    setTargetRateUnit(preset.targetRateUnit || 'anual');
    setTargetTimeUnit(preset.targetTimeUnit || 'anual');

    if (preset.target === 'P') {
      setKnownForP(preset.interest != null ? 'I' : 'F');
    } else if (preset.target === 'i') {
      setKnownForI(preset.interest != null ? 'I' : 'F');
    } else if (preset.target === 'n') {
      if (preset.multiplier != null) setKnownForN('multiplier');
      else if (preset.futureAmount != null) setKnownForN('F');
      else setKnownForN('I');
    }

    runCalculation(preset);
  }, [preset]);

  async function runCalculation(customPayload) {
    setError('');
    setLoading(true);
    try {
      const payload = customPayload || buildPayload();
      const data = await api.calculate(payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function buildPayload() {
    const payload = { target, daysPerYear: Number(daysPerYear) };

    if (target === 'I' || target === 'F') {
      payload.principal = Number(principal);
      payload.ratePercent = Number(ratePercent);
      payload.rateUnit = rateUnit;
      payload.timeValue = Number(timeValue);
      payload.timeUnit = timeUnit;
    } else if (target === 'P') {
      payload.ratePercent = Number(ratePercent);
      payload.rateUnit = rateUnit;
      payload.timeValue = Number(timeValue);
      payload.timeUnit = timeUnit;
      if (knownForP === 'F') payload.futureAmount = Number(futureAmount);
      else payload.interest = Number(interest);
    } else if (target === 'i') {
      payload.principal = Number(principal);
      payload.timeValue = Number(timeValue);
      payload.timeUnit = timeUnit;
      payload.targetRateUnit = targetRateUnit;
      if (knownForI === 'F') payload.futureAmount = Number(futureAmount);
      else payload.interest = Number(interest);
    } else if (target === 'n') {
      payload.principal = Number(principal);
      payload.ratePercent = Number(ratePercent);
      payload.rateUnit = rateUnit;
      payload.targetTimeUnit = targetTimeUnit;
      if (knownForN === 'multiplier') payload.multiplier = Number(multiplier);
      else if (knownForN === 'F') payload.futureAmount = Number(futureAmount);
      else payload.interest = Number(interest);
    }

    return payload;
  }

  function handleSubmit(e) {
    e.preventDefault();
    runCalculation();
  }

  return (
    <div className="workspace-grid">
      <form className="card" onSubmit={handleSubmit}>
        <h2>Calculadora básica (I, F, P, i, n)</h2>

        <div className="field" style={{ marginBottom: '0.9rem' }}>
          <label>¿Qué variable deseas calcular?</label>
          <div className="segmented">
            {TARGETS.map((item) => (
              <button
                type="button"
                key={item.value}
                className={`seg-btn ${target === item.value ? 'active' : ''}`}
                onClick={() => setTarget(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          {target !== 'P' && (
            <div className="field">
              <label>Capital inicial (P)</label>
              <input
                type="number"
                step="any"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                required
              />
            </div>
          )}

          {target === 'P' && (
            <>
              <div className="field">
                <label>Dato conocido para despejar P</label>
                <select value={knownForP} onChange={(e) => setKnownForP(e.target.value)}>
                  <option value="F">Monto Futuro (F)</option>
                  <option value="I">Interés ganado (I)</option>
                </select>
              </div>
              <div className="field">
                <label>{knownForP === 'F' ? 'Monto Futuro (F)' : 'Interés (I)'}</label>
                <input
                  type="number"
                  step="any"
                  value={knownForP === 'F' ? futureAmount : interest}
                  onChange={(e) =>
                    knownForP === 'F'
                      ? setFutureAmount(e.target.value)
                      : setInterest(e.target.value)
                  }
                  required
                />
              </div>
            </>
          )}

          {target === 'i' && (
            <>
              <div className="field">
                <label>Dato conocido para despejar i</label>
                <select value={knownForI} onChange={(e) => setKnownForI(e.target.value)}>
                  <option value="F">Monto Futuro (F)</option>
                  <option value="I">Interés ganado (I)</option>
                </select>
              </div>
              <div className="field">
                <label>{knownForI === 'F' ? 'Monto Futuro (F)' : 'Interés (I)'}</label>
                <input
                  type="number"
                  step="any"
                  value={knownForI === 'F' ? futureAmount : interest}
                  onChange={(e) =>
                    knownForI === 'F'
                      ? setFutureAmount(e.target.value)
                      : setInterest(e.target.value)
                  }
                  required
                />
              </div>
            </>
          )}

          {target === 'n' && (
            <>
              <div className="field">
                <label>Dato conocido para despejar n</label>
                <select value={knownForN} onChange={(e) => setKnownForN(e.target.value)}>
                  <option value="I">Interés ganado (I)</option>
                  <option value="F">Monto Futuro (F)</option>
                  <option value="multiplier">Múltiplo (2 = duplicar, 3 = triplicar)</option>
                </select>
              </div>
              <div className="field">
                <label>
                  {knownForN === 'multiplier'
                    ? 'Múltiplo del capital (k)'
                    : knownForN === 'F'
                    ? 'Monto Futuro (F)'
                    : 'Interés (I)'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={
                    knownForN === 'multiplier'
                      ? multiplier
                      : knownForN === 'F'
                      ? futureAmount
                      : interest
                  }
                  onChange={(e) => {
                    if (knownForN === 'multiplier') setMultiplier(e.target.value);
                    else if (knownForN === 'F') setFutureAmount(e.target.value);
                    else setInterest(e.target.value);
                  }}
                  required
                />
              </div>
            </>
          )}

          {target !== 'i' && (
            <>
              <div className="field">
                <label>Tasa de interés (%)</label>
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
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>{u.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {target === 'i' && (
            <div className="field">
              <label>Expresar tasa resultante como</label>
              <select value={targetRateUnit} onChange={(e) => setTargetRateUnit(e.target.value)}>
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>{u.label}</option>
                ))}
              </select>
            </div>
          )}

          {target !== 'n' && (
            <>
              <div className="field">
                <label>Tiempo (n)</label>
                <input
                  type="number"
                  step="any"
                  value={timeValue}
                  onChange={(e) => setTimeValue(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Unidad del tiempo</label>
                <select value={timeUnit} onChange={(e) => setTimeUnit(e.target.value)}>
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>{u.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {target === 'n' && (
            <div className="field">
              <label>Expresar tiempo resultante en</label>
              <select value={targetTimeUnit} onChange={(e) => setTargetTimeUnit(e.target.value)}>
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>{u.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="field full">
            <label>Base para días (si usas unidad diaria)</label>
            <select value={daysPerYear} onChange={(e) => setDaysPerYear(Number(e.target.value))}>
              <option value={360}>360 días (Año comercial / ordinario)</option>
              <option value={365}>365 días (Año calendario / exacto)</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Calculando...' : 'Calcular Interés Simple'}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
      </form>

      <div className="card">
        <h2>Resultado y desarrollo</h2>
        {!result ? (
          <p className="muted">
            Completa los datos o selecciona un ejercicio del libro para ver el resultado, el diagrama de flujo y la tabla lineal período a período.
          </p>
        ) : (
          <>
            <div className="kpi-grid">
              <div className={`kpi ${result.target === 'I' ? 'highlight' : ''}`}>
                <div className="kpi-label">Interés (I)</div>
                <div className="kpi-value">${result.interest.toLocaleString('es-BO')}</div>
              </div>
              <div className={`kpi ${result.target === 'F' ? 'highlight' : ''}`}>
                <div className="kpi-label">Monto Futuro (F)</div>
                <div className="kpi-value">${result.futureAmount.toLocaleString('es-BO')}</div>
              </div>
              <div className={`kpi ${result.target === 'P' ? 'highlight' : ''}`}>
                <div className="kpi-label">Capital (P)</div>
                <div className="kpi-value">${result.principal.toLocaleString('es-BO')}</div>
              </div>
              <div className={`kpi ${result.target === 'i' ? 'highlight' : ''}`}>
                <div className="kpi-label">Tasa (i)</div>
                <div className="kpi-value">{result.ratePercent}% {result.rateUnit}</div>
              </div>
              <div className={`kpi ${result.target === 'n' ? 'highlight' : ''}`}>
                <div className="kpi-label">Tiempo (n)</div>
                <div className="kpi-value">{result.timeValue} ({result.timeUnit})</div>
              </div>
            </div>

            <div className="muted">
              <strong>Fórmula aplicada:</strong> <code>{result.formulaUsed}</code>
            </div>

            <CashFlowDiagram result={result} />

            <h3>Paso a paso</h3>
            <ol className="steps-list">
              {result.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>

            <h3>Tabla de crecimiento lineal (capital original constante)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Período</th>
                    <th>Capital (P)</th>
                    <th>Interés período</th>
                    <th>Interés acum.</th>
                    <th>Saldo (F)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.schedule.map((row) => (
                    <tr key={row.label}>
                      <td>{row.label}</td>
                      <td>${row.principal.toLocaleString('es-BO')}</td>
                      <td>${row.periodInterest.toLocaleString('es-BO')}</td>
                      <td>${row.accumulatedInterest.toLocaleString('es-BO')}</td>
                      <td><strong>${row.futureAmount.toLocaleString('es-BO')}</strong></td>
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
