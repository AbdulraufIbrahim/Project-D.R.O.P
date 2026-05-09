export const plants = {
  maize: { name: 'Maize / Corn', criticalMoisture: 30, tip: 'Maize needs watering when soil drops below 30%.' },
  wheat: { name: 'Wheat', criticalMoisture: 25, tip: 'Wheat can wait until soil drops to 25%.' },
  tomato: { name: 'Tomato', criticalMoisture: 35, tip: 'Tomatoes are sensitive. Water before soil drops below 35%.' },
  beans: { name: 'Beans', criticalMoisture: 30, tip: 'Beans need consistent moisture around 30% and above.' },
  cassava: { name: 'Cassava', criticalMoisture: 20, tip: 'Cassava is resilient and can tolerate lower moisture.' },
  rice: { name: 'Rice', criticalMoisture: 55, tip: 'Rice needs high moisture. Keep soil above 55%.' },
  custom: { name: 'Custom', criticalMoisture: 25, tip: 'Choose your own crop stress threshold.' },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function predictTTD(temperature, moisture) {
  const tempNorm = (temperature - 15) / 30;
  const moistureNorm = moisture / 100;
  const baseTTD = 72 * Math.pow(moistureNorm, 1.4) * Math.exp(-2.2 * tempNorm);
  const penalty = 8 * tempNorm * Math.pow(1 - moistureNorm, 2);
  const raw = baseTTD - penalty;
  return Math.round(clamp(raw, 0.1, 72) * 100) / 100;
}

export function buildDecayCurve(moisture, temperature, humidity = 60) {
  const humFactor = 1 - 0.3 * ((humidity - 50) / 50);
  const lambda = (0.015 + 0.0045 * (temperature - 15)) * humFactor;
  return Array.from({ length: 25 }, (_, hour) => Math.max(5, moisture * Math.exp(-lambda * hour)));
}

export function ttdForPlant(moisture, temperature, humidity, threshold) {
  if (moisture <= threshold) return 0;
  const curve = buildDecayCurve(moisture, temperature, humidity);

  for (let i = 1; i < curve.length; i += 1) {
    if (curve[i] <= threshold) {
      const fraction = (curve[i - 1] - threshold) / (curve[i - 1] - curve[i]);
      return Math.round((i - 1 + fraction) * 10) / 10;
    }
  }

  return Math.min(72, predictTTD(temperature, moisture));
}

export function computeKPIs(temperature, moisture, ttd) {
  return {
    evapRate: Math.round((0.08 + 0.005 * (temperature - 15)) * 1000) / 1000,
    riskScore: Math.round(clamp(100 - (ttd / 72) * 100, 0, 100) * 10) / 10,
    waterSaved: Math.round(Math.max(0, (moisture / 100) * 3.5) * 100) / 100,
  };
}

export function getStatus(ttd) {
  if (ttd < 2) return { label: 'Critical', tone: 'critical', color: '#c24141' };
  if (ttd < 12) return { label: 'Caution', tone: 'caution', color: '#b7791f' };
  return { label: 'Stable', tone: 'stable', color: '#168257' };
}

export function etaText(ttd) {
  if (ttd >= 72) return 'No watering needed for 3+ days';
  const waterAt = new Date(Date.now() + ttd * 3600000);
  const time = waterAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  const day = waterAt.toDateString() === today.toDateString() ? 'today' : 'tomorrow';
  return `Water by ${time} ${day}`;
}
