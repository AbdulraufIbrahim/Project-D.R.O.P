export const plants = {
  maize: { name: 'Maize / Corn', criticalMoisture: 30, tip: 'The SmartDropX automatic trigger is 30% normally and 38% during heat stress.' },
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

export const SAFETY = {
  autoStart: 30,
  heatStressStart: 38,
  autoStop: 42,
  heatStressTemperature: 32,
  lowAirHumidity: 40,
  minWaterLevel: 15,
  conserveWaterLevel: 30,
  maxPumpSeconds: 30,
  staleAfterMs: 15_000,
};

export function isHeatStress(temperature, humidity) {
  return temperature >= SAFETY.heatStressTemperature || humidity <= SAFETY.lowAirHumidity;
}

export function activeTrigger(temperature, humidity) {
  return isHeatStress(temperature, humidity) ? SAFETY.heatStressStart : SAFETY.autoStart;
}

export function buildDecayCurve(moisture, temperature, humidity = 60) {
  const humFactor = clamp(1 - 0.3 * ((humidity - 50) / 50), 0.7, 1.3);
  const lambda = Math.max(0.005, (0.015 + 0.0045 * (temperature - 15)) * humFactor);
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

  return 24;
}

export function computeKPIs(temperature, humidity, moisture, waterLevel) {
  const trigger = activeTrigger(temperature, humidity);
  const dryness = clamp((trigger - moisture) / trigger, 0, 1);
  const tankRisk = clamp((SAFETY.minWaterLevel - waterLevel) / SAFETY.minWaterLevel, 0, 1);
  return {
    trigger,
    heatStress: isHeatStress(temperature, humidity),
    riskScore: Math.round(clamp(dryness * 80 + tankRisk * 20, 0, 100)),
    tankReserve: Math.max(0, Math.round(waterLevel - SAFETY.minWaterLevel)),
  };
}

export function getStatus({ moisture, waterLevel, droughtCritical, tankLow, temperature, humidity }) {
  if (droughtCritical || (moisture < activeTrigger(temperature, humidity) && waterLevel <= SAFETY.minWaterLevel)) {
    return { label: 'Drought critical', tone: 'critical', color: '#c24141' };
  }
  if (tankLow || waterLevel <= SAFETY.minWaterLevel || moisture < activeTrigger(temperature, humidity)) {
    return { label: 'Attention needed', tone: 'caution', color: '#b7791f' };
  }
  return { label: 'Protected', tone: 'stable', color: '#168257' };
}

export function etaText(ttd) {
  if (ttd <= 0) return 'The selected threshold has already been reached.';
  if (ttd >= 24) return 'No threshold crossing predicted in the next 24 hours.';
  const waterAt = new Date(Date.now() + ttd * 3600000);
  return `Threshold expected around ${waterAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
}
