import {
  Chart,
  LineController,
  LineElement,
  BarController,
  BarElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';

let isRegistered = false;

/**
 * Registra de forma idempotente y centralizada todos los controladores,
 * elementos, escalas y plugins de Chart.js requeridos en la plataforma FitCoach.
 * Garantiza que cualquier componente lazy-loaded que use gráficas (líneas, barras, etc.)
 * funcione de forma segura e independiente del orden de navegación.
 */
export function initChartJs(): typeof Chart {
  if (!isRegistered) {
    Chart.register(
      LineController,
      LineElement,
      BarController,
      BarElement,
      PointElement,
      CategoryScale,
      LinearScale,
      Filler,
      Tooltip,
      Legend,
      annotationPlugin
    );
    isRegistered = true;
  }
  return Chart;
}

// Registro garantizado al importar el módulo
initChartJs();

export { Chart };
