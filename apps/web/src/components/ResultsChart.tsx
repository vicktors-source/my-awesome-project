"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SimulationPoint } from "@/lib/sglt2/types";

type SeriesConfig = {
  key: keyof SimulationPoint;
  label: string;
  color: string;
  yAxisId?: string;
};

type ResultsChartProps = {
  title: string;
  data: SimulationPoint[];
  series: SeriesConfig[];
  yLabel: string;
  dualAxis?: boolean;
};

export function ResultsChart({
  title,
  data,
  series,
  yLabel,
  dualAxis = false,
}: ResultsChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="chart-card">
      <h3>{title}</h3>
      <div className="chart-card__plot">
        {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              type="number"
              domain={[0, 24]}
              tickCount={7}
              stroke="var(--muted)"
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              label={{
                value: "Time (h)",
                position: "insideBottom",
                offset: -2,
                fill: "var(--muted)",
              }}
            />
            <YAxis
              yAxisId="left"
              stroke="var(--muted)"
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              label={{
                value: yLabel,
                angle: -90,
                position: "insideLeft",
                fill: "var(--muted)",
              }}
            />
            {dualAxis && (
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="var(--muted)"
                tick={{ fill: "var(--muted)", fontSize: 12 }}
              />
            )}
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "0.5rem",
              }}
              labelFormatter={(value) => `t = ${Number(value).toFixed(2)} h`}
            />
            <Legend />
            {series.map((item) => (
              <Line
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.label}
                stroke={item.color}
                strokeWidth={2}
                dot={false}
                yAxisId={item.yAxisId ?? "left"}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
        ) : null}
      </div>
    </section>
  );
}
