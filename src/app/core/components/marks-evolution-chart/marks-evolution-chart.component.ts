import { Component, computed, input } from '@angular/core';
import type { MarksEvolutionSeries } from '@core/models/testAssignment.model';
import type {
  ApexAnnotations,
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexGrid,
  ApexLegend,
  ApexMarkers,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
} from 'ng-apexcharts';
import { ChartComponent } from 'ng-apexcharts';

/** Paleta categórica en orden fijo; a partir del noveno alumno se usa gris neutro. */
const SERIES_COLORS = [
  '#2a78d6',
  '#eb6834',
  '#1baf7a',
  '#eda100',
  '#e87ba4',
  '#008300',
  '#6250d6',
  '#e34948',
] as const;
const OTHER_COLOR = '#9ca3af';

const TEXT_COLOR = '#111827';
const MUTED_COLOR = '#6b7280';
const GRID_COLOR = '#e5e7eb';
const THRESHOLD_COLOR = '#4b5563';

const MIN_MARK = 0;
const MAX_MARK = 10;

/**
 * Gráfica de líneas (ApexCharts) con la nota de cada intento a lo largo del tiempo.
 * Presentacional: recibe las líneas a mostrar (alumnos, tests…) y el orden de color de cada una.
 */
@Component({
  selector: 'app-marks-evolution-chart',
  templateUrl: './marks-evolution-chart.component.html',
  imports: [ChartComponent],
})
export class MarksEvolutionChartComponent {
  /** Líneas a dibujar, cada una con sus intentos ordenados por fecha. */
  readonly evolutions = input.required<readonly MarksEvolutionSeries[]>();
  /**
   * Orden de todas las líneas posibles: fija el color de cada una para que no cambie
   * al filtrar.
   */
  readonly colorOrder = input.required<readonly MarksEvolutionSeries['id'][]>();
  readonly passingMark = input.required<number>();
  readonly passingMarkLabel = input.required<string>();

  protected readonly series = computed<ApexAxisChartSeries>(() =>
    this.evolutions().map(({ name, attempts }) => ({
      name,
      data: attempts.map((attempt) => ({
        x: Date.parse(attempt.completionDate),
        y: attempt.mark,
      })),
    })),
  );

  protected readonly colors = computed(() =>
    this.evolutions().map(({ id }) => {
      const index = this.colorOrder().indexOf(id);
      return index >= 0 && index < SERIES_COLORS.length ? SERIES_COLORS[index] : OTHER_COLOR;
    }),
  );

  protected readonly annotations = computed<ApexAnnotations>(() => ({
    yaxis: [
      {
        y: this.passingMark(),
        borderColor: THRESHOLD_COLOR,
        strokeDashArray: 6,
        label: {
          text: this.passingMarkLabel(),
          position: 'left',
          textAnchor: 'start',
          borderWidth: 0,
          style: { background: 'transparent', color: THRESHOLD_COLOR, fontSize: '12px' },
        },
      },
    ],
  }));

  protected readonly chart: ApexChart = {
    type: 'line',
    height: 380,
    fontFamily: 'inherit',
    foreColor: MUTED_COLOR,
    toolbar: { show: false },
    zoom: { enabled: false },
  };

  protected readonly stroke: ApexStroke = { curve: 'straight', width: 2 };

  protected readonly markers: ApexMarkers = {
    size: 5,
    strokeColors: '#ffffff',
    strokeWidth: 2,
    hover: { size: 7 },
  };

  protected readonly dataLabels: ApexDataLabels = { enabled: false };

  protected readonly grid: ApexGrid = {
    borderColor: GRID_COLOR,
    strokeDashArray: 0,
    xaxis: { lines: { show: false } },
  };

  protected readonly xaxis: ApexXAxis = {
    type: 'datetime',
    labels: { datetimeUTC: false, format: 'dd/MM' },
    axisBorder: { color: '#9ca3af' },
    tooltip: { enabled: false },
  };

  protected readonly yaxis: ApexYAxis = {
    min: MIN_MARK,
    max: MAX_MARK,
    tickAmount: 5,
    labels: { formatter: (value) => value.toFixed(0) },
  };

  protected readonly legend: ApexLegend = {
    position: 'top',
    horizontalAlign: 'left',
    showForSingleSeries: false,
    labels: { colors: TEXT_COLOR },
    markers: { size: 6 },
  };

  protected readonly tooltip: ApexTooltip = {
    shared: false,
    intersect: true,
    x: { format: 'dd/MM/yyyy HH:mm' },
    y: {
      formatter: (value) => value?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? '',
    },
  };
}
