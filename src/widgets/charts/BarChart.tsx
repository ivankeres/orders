import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

export function BarChart({
  labels,
  values,
  label,
}: {
  labels: string[];
  values: number[];
  label: string;
}) {
  return (
    <div style={{ height: 260 }} role="img" aria-label={label}>
      <Bar
        data={{
          labels,
          datasets: [{ label, data: values, backgroundColor: '#6c5ce7', borderRadius: 4 }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 150 },
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        }}
      />
    </div>
  );
}
