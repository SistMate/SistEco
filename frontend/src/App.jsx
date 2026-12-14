import { useEffect, useState } from 'react';
import { api } from './services/api';
import BasicCalculator from './components/BasicCalculator';
import DateInterestCalc from './components/DateInterestCalc';
import FocalEquivalence from './components/FocalEquivalence';
import PropositionChecker from './components/PropositionChecker';

const TABS = [
  { id: 'basic', label: 'Calculadora I, F, P, i, n' },
  { id: 'dates', label: 'Fechas reales (días)' },
  { id: 'focal', label: 'Fecha focal' },
  { id: 'propositions', label: 'Verificador V/F' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('basic');
  const [presets, setPresets] = useState([]);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [activePreset, setActivePreset] = useState({ mode: null, payload: null });

  useEffect(() => {
    api
      .getPresets()
      .then((data) => setPresets(data.exercises || []))
      .catch(() => setPresets([]));
  }, []);

  function loadSelectedPreset() {
    const found = presets.find((p) => p.id === selectedPresetId);
    if (!found) return;
    setActiveTab(found.mode);
    setActivePreset({ mode: found.mode, payload: { ...found.payload, _ts: Date.now() } });
  }

  const currentPresetInfo = presets.find((p) => p.id === selectedPresetId);

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <span className="hero-badge">UMSS · Sistemas Económicos · M. Sc. Emir Vargas</span>
          <h1>Calculadora de Interés Simple</h1>
          <p>
            Basada en la Unidad 2 («Valor del dinero en el tiempo»): I, F, P, i, n, fechas reales, fecha focal y equivalencias.
          </p>
        </div>
      </header>

      <section className="formula-strip" aria-label="Fórmulas de interés simple">
        <div className="formula-pill">
          <span>Interés simple</span>
          <code>I = P · i · n</code>
        </div>
        <div className="formula-pill">
          <span>Monto futuro</span>
          <code>F = P(1 + i·n)</code>
        </div>
        <div className="formula-pill">
          <span>Capital / Valor presente</span>
          <code>P = F / (1 + i·n)</code>
        </div>
        <div className="formula-pill">
          <span>Tasa por período</span>
          <code>i = I / (P·n)</code>
        </div>
        <div className="formula-pill">
          <span>Número de períodos</span>
          <code>n = I / (P·i)</code>
        </div>
      </section>

      {presets.length > 0 && (
        <section className="presets-bar">
          <div>
            <strong>Ejercicios del documento:</strong>
            {currentPresetInfo && (
              <div className="muted">Esperado: {currentPresetInfo.expected}</div>
            )}
          </div>
          <div className="presets-select-row">
            <select
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
            >
              <option value="">-- Seleccionar ejercicio del libro para probar --</option>
              {presets.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  [{ex.category}] {ex.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-primary"
              disabled={!selectedPresetId}
              onClick={loadSelectedPreset}
            >
              Cargar y resolver
            </button>
          </div>
        </section>
      )}

      <nav className="tabs" aria-label="Módulos de cálculo">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {activeTab === 'basic' && (
        <BasicCalculator preset={activePreset.mode === 'basic' ? activePreset.payload : null} />
      )}
      {activeTab === 'dates' && (
        <DateInterestCalc preset={activePreset.mode === 'dates' ? activePreset.payload : null} />
      )}
      {activeTab === 'focal' && (
        <FocalEquivalence preset={activePreset.mode === 'focal' ? activePreset.payload : null} />
      )}
      {activeTab === 'propositions' && (
        <PropositionChecker
          preset={activePreset.mode === 'propositions' ? activePreset.payload : null}
        />
      )}
    </div>
  );
}
