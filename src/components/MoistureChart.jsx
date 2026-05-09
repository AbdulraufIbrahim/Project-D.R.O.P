import { useEffect, useRef } from 'react';
import {
  Chart,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  LineController,
  Filler,
  Tooltip,
} from 'chart.js';

Chart.register(CategoryScale, LinearScale, LineElement, PointElement, LineController, Filler, Tooltip);

export default function MoistureChart({ values, threshold = 20 }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const labels = Array.from({ length: values.length }, (_, index) => `${index}h`);
    const thresholdLine = values.map(() => threshold);

    if (!chartRef.current) {
      chartRef.current = new Chart(canvasRef.current, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Soil moisture',
              data: values,
              borderColor: '#177e89',
              backgroundColor: 'rgba(23, 126, 137, 0.12)',
              borderWidth: 3,
              pointRadius: 2,
              tension: 0.35,
              fill: true,
            },
            {
              label: 'Stress threshold',
              data: thresholdLine,
              borderColor: '#c24141',
              borderWidth: 2,
              pointRadius: 0,
              borderDash: [6, 5],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: context => `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`,
              },
            },
          },
          scales: {
            x: {
              grid: { color: 'rgba(99, 112, 131, 0.14)' },
              ticks: { color: '#637083', maxTicksLimit: 9 },
            },
            y: {
              min: 0,
              max: 105,
              grid: { color: 'rgba(99, 112, 131, 0.14)' },
              ticks: { color: '#637083' },
            },
          },
        },
      });
      return;
    }

    chartRef.current.data.labels = labels;
    chartRef.current.data.datasets[0].data = values;
    chartRef.current.data.datasets[1].data = thresholdLine;
    chartRef.current.update('none');
  }, [values, threshold]);

  useEffect(() => () => {
    chartRef.current?.destroy();
    chartRef.current = null;
  }, []);

  return <canvas ref={canvasRef} aria-label="Soil moisture forecast chart" />;
}
