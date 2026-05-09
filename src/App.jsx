import { useEffect, useMemo, useState } from 'react';
import { fieldNames, listenToPath, paths, sendPumpCommand } from './lib/firebase';
import {
  buildDecayCurve,
  clamp,
  computeKPIs,
  etaText,
  getStatus,
  plants,
  predictTTD,
  ttdForPlant,
} from './lib/irrigation';
import MoistureChart from './components/MoistureChart';
import './styles.css';

const defaultReading = {
  temperature: 28,
  humidity: 60,
  moisture: 0,
  waterLevel: 0,
  pumpOn: false,
  autoIrrigation: false,
};

const commands = [
  { label: 'Auto', value: 'auto_on', tone: 'safe' },
  { label: 'Pump On', value: 'pump_on', tone: 'primary' },
  { label: 'Pump Off', value: 'pump_off', tone: 'neutral' },
  { label: 'Stop All', value: 'auto_off', tone: 'danger' },
];

function readNumber(value, fallback) {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function mapFirebaseReading(data) {
  if (!data) return null;
  return {
    temperature: readNumber(data[fieldNames.temperature], defaultReading.temperature),
    humidity: readNumber(data[fieldNames.humidity], defaultReading.humidity),
    moisture: readNumber(data[fieldNames.soilMoisture], defaultReading.moisture),
    waterLevel: readNumber(data[fieldNames.waterLevelPct], defaultReading.waterLevel),
    pumpOn: data[fieldNames.pumpOn] === true,
    autoIrrigation: data[fieldNames.autoIrrigation] === true,
  };
}

function MetricCard({ label, value, unit, muted }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {unit && <small>{unit}</small>}
      {muted && <em>{muted}</em>}
    </article>
  );
}

function ConnectionBadge({ state }) {
  const label = state === 'online' ? 'Live' : state === 'demo' ? 'Demo' : state === 'error' ? 'Blocked' : 'Connecting';
  return (
    <div className={`connection-badge ${state}`}>
      <span />
      {label}
    </div>
  );
}

function Dashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [connection, setConnection] = useState('connecting');
  const [reading, setReading] = useState(defaultReading);
  const [control, setControl] = useState(null);
  const [controlMessage, setControlMessage] = useState('Waiting for device status...');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pendingCommand, setPendingCommand] = useState('');
  const [calculator, setCalculator] = useState({
    crop: 'maize',
    temperature: 28,
    humidity: 60,
    moisture: 45,
    threshold: 25,
    result: null,
  });

  useEffect(() => {
    const offReading = listenToPath(paths.latest, data => {
      const mapped = mapFirebaseReading(data);
      if (!mapped) return;
      setReading(mapped);
      setConnection('online');
      setLastUpdated(new Date());
    }, error => {
      console.error('Firebase reading error', error);
      setConnection('error');
      setControlMessage('Firebase blocked dashboard access. Publish database.rules.json in RTDB Rules.');
    });

    const offControl = listenToPath(paths.control, data => {
      setControl(data);
      if (!data?.command) return;
      const label = data.command.replace('_', ' ');
      setControlMessage(data.acknowledged ? `ESP acknowledged: ${label}.` : `Waiting for ESP: ${label}.`);
    }, error => {
      console.error('Firebase control error', error);
      setConnection('error');
      setControlMessage('Firebase blocked web control. Publish database.rules.json in RTDB Rules.');
    });

    return () => {
      offReading();
      offControl();
    };
  }, []);

  const normalized = useMemo(() => ({
    temperature: clamp(reading.temperature, 15, 45),
    humidity: clamp(reading.humidity, 10, 100),
    moisture: clamp(reading.moisture, 0, 100),
    waterLevel: clamp(reading.waterLevel, 0, 100),
    pumpOn: reading.pumpOn,
    autoIrrigation: reading.autoIrrigation,
  }), [reading]);

  const ttd = useMemo(
    () => predictTTD(normalized.temperature, normalized.moisture),
    [normalized.temperature, normalized.moisture],
  );
  const status = getStatus(ttd);
  const kpis = computeKPIs(normalized.temperature, normalized.moisture, ttd);
  const curve = useMemo(
    () => buildDecayCurve(normalized.moisture, normalized.temperature, normalized.humidity),
    [normalized.moisture, normalized.temperature, normalized.humidity],
  );

  async function handleCommand(command) {
    if (command === 'pump_on' && normalized.waterLevel > 0 && normalized.waterLevel < 10) {
      setControlMessage('Pump On blocked: water tank is too low.');
      return;
    }

    setPendingCommand(command);
    setControlMessage(`Sending ${command.replace('_', ' ')}...`);
    try {
      await sendPumpCommand(command);
      setControlMessage(`Command sent: ${command.replace('_', ' ')}.`);
    } catch (error) {
      console.error('Command failed', error);
      setControlMessage('Command failed. Check Firebase rules and internet access.');
    } finally {
      setPendingCommand('');
    }
  }

  function runCalculation() {
    const crop = plants[calculator.crop];
    const threshold = calculator.crop === 'custom' ? calculator.threshold : crop.criticalMoisture;
    const resultTtd = ttdForPlant(
      calculator.moisture,
      calculator.temperature,
      calculator.humidity,
      threshold,
    );
    setCalculator(current => ({ ...current, result: { ttd: resultTtd, threshold } }));
  }

  const calcCrop = plants[calculator.crop];
  const calcStatus = calculator.result ? getStatus(calculator.result.ttd) : null;
  const calcCurve = calculator.result
    ? buildDecayCurve(calculator.moisture, calculator.temperature, calculator.humidity)
    : [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="/smart-drop-logo.jpg" alt="Smart Drop logo" />
          <div>
            <strong>Smart Drop</strong>
            <span>ESP32 irrigation dashboard</span>
          </div>
        </div>
        <div className="topbar-meta">
          <ConnectionBadge state={connection} />
          <span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'No live reading yet'}</span>
        </div>
      </header>

      <nav className="tabs" aria-label="Dashboard sections">
        <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
        <button className={activeTab === 'calculator' ? 'active' : ''} onClick={() => setActiveTab('calculator')}>Crop Calculator</button>
      </nav>

      {activeTab === 'dashboard' && (
        <main className="page">
          <section className="hero">
            <div>
              <p className="eyebrow">Professional irrigation command center</p>
              <h1>Monitor field conditions and control the pump in real time.</h1>
              <p className="hero-copy">Firebase connects your ESP32, Telegram commands, Bluetooth control, and this web dashboard through one shared irrigation state.</p>
            </div>
            <div className="status-card">
              <span>Current Pump State</span>
              <strong>{normalized.pumpOn ? 'Pump Running' : 'Pump Standby'}</strong>
              <p>{normalized.autoIrrigation ? 'Automatic irrigation is enabled.' : 'Manual mode or stopped.'}</p>
            </div>
          </section>

          <section className="metric-grid">
            <MetricCard label="Temperature" value={normalized.temperature.toFixed(1)} unit="deg C" />
            <MetricCard label="Humidity" value={normalized.humidity.toFixed(0)} unit="%" />
            <MetricCard label="Soil Moisture" value={normalized.moisture.toFixed(0)} unit="%" />
            <MetricCard label="Water Tank" value={normalized.waterLevel.toFixed(0)} unit="%" />
          </section>

          <section className="dashboard-grid">
            <article className="panel ttd-panel">
              <span>Time Until Watering</span>
              <strong style={{ color: status.color }}>{ttd}</strong>
              <small>hours</small>
              <div className={`pill ${status.tone}`}>{status.label}</div>
              <p>{etaText(ttd)}</p>
            </article>

            <article className="panel control-panel">
              <div className="panel-header">
                <div>
                  <span className="panel-kicker">Pump Control</span>
                  <h2>Send web commands</h2>
                </div>
                <span className="control-state">{control?.acknowledged ? 'Acknowledged' : 'Ready'}</span>
              </div>
              <p className="control-message">{controlMessage}</p>
              <div className="command-row">
                {commands.map(command => (
                  <button
                    key={command.value}
                    className={`command-button ${command.tone}`}
                    disabled={Boolean(pendingCommand)}
                    onClick={() => handleCommand(command.value)}
                  >
                    {pendingCommand === command.value ? 'Sending...' : command.label}
                  </button>
                ))}
              </div>
            </article>
          </section>

          <section className="metric-grid compact">
            <MetricCard label="Drying Rate" value={`${kpis.evapRate}`} unit="%/hr" />
            <MetricCard label="Drought Risk" value={`${kpis.riskScore}`} unit="/ 100" muted={kpis.riskScore > 70 ? 'High' : kpis.riskScore > 40 ? 'Moderate' : 'Low'} />
            <MetricCard label="Water Saved" value={`${kpis.waterSaved}`} unit="L est." />
            <MetricCard label="Last Command" value={control?.command ? control.command.replace('_', ' ') : 'None'} />
          </section>

          <section className="panel chart-panel">
            <div className="panel-header">
              <div>
                <span className="panel-kicker">Forecast</span>
                <h2>Moisture trend over 24 hours</h2>
              </div>
              <span className={`pill ${status.tone}`}>{status.label}</span>
            </div>
            <div className="chart-wrap">
              <MoistureChart values={curve} threshold={20} />
            </div>
          </section>
        </main>
      )}

      {activeTab === 'calculator' && (
        <main className="page">
          <section className="calculator-layout">
            <article className="panel">
              <div className="panel-header">
                <div>
                  <span className="panel-kicker">Scenario Planner</span>
                  <h2>Crop watering calculator</h2>
                </div>
              </div>

              <label>
                Crop
                <select value={calculator.crop} onChange={event => setCalculator({ ...calculator, crop: event.target.value, result: null })}>
                  {Object.entries(plants).map(([key, crop]) => (
                    <option key={key} value={key}>{crop.name}</option>
                  ))}
                </select>
              </label>
              <p className="field-note">{calcCrop.tip}</p>

              <RangeField label="Temperature" unit="deg C" min={15} max={45} value={calculator.temperature} onChange={temperature => setCalculator({ ...calculator, temperature, result: null })} />
              <RangeField label="Humidity" unit="%" min={10} max={100} value={calculator.humidity} onChange={humidity => setCalculator({ ...calculator, humidity, result: null })} />
              <RangeField label="Soil Moisture" unit="%" min={0} max={100} value={calculator.moisture} onChange={moisture => setCalculator({ ...calculator, moisture, result: null })} />
              {calculator.crop === 'custom' && (
                <RangeField label="Critical Threshold" unit="%" min={5} max={80} value={calculator.threshold} onChange={threshold => setCalculator({ ...calculator, threshold, result: null })} />
              )}
              <button className="primary-action" onClick={runCalculation}>Calculate Watering Time</button>
            </article>

            <article className="panel result-panel">
              {!calculator.result ? (
                <div className="empty-state">
                  <h2>Run a calculation</h2>
                  <p>Adjust the inputs and calculate to preview watering urgency for the selected crop.</p>
                </div>
              ) : (
                <>
                  <span className="panel-kicker">Result</span>
                  <strong style={{ color: calcStatus.color }}>{calculator.result.ttd}</strong>
                  <small>hours until threshold</small>
                  <div className={`pill ${calcStatus.tone}`}>{calcStatus.label}</div>
                  <p>{etaText(calculator.result.ttd)}</p>
                  <div className="chart-wrap small">
                    <MoistureChart values={calcCurve} threshold={calculator.result.threshold} />
                  </div>
                </>
              )}
            </article>
          </section>
        </main>
      )}
    </div>
  );
}

function RangeField({ label, unit, min, max, value, onChange }) {
  return (
    <label>
      <span className="range-label">
        {label}
        <strong>{value} {unit}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={event => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export default Dashboard;
