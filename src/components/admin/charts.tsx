"use client";

import React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney, formatShortMoney } from "@/lib/currency";

export const CHART_COLORS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#f43f5e", "#06b6d4"];

const axis = { fontSize: 11, fill: "#94a3b8" };
const tip = { contentStyle: { borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12, boxShadow: "0 8px 24px rgba(15,23,42,.08)" } };

export interface Series { key: string; label: string; color?: string }

export function AreaTrend({ data, xKey = "label", series, height = 280, money }: { data: Record<string, number | string>[]; xKey?: string; series: Series[]; height?: number | `${number}%`; money?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ left: -12, right: 8, top: 8 }}>
        <defs>{series.map((s, i) => (
          <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={s.color || CHART_COLORS[i]} stopOpacity={0.3} /><stop offset="95%" stopColor={s.color || CHART_COLORS[i]} stopOpacity={0} />
          </linearGradient>))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => (money ? formatShortMoney(Number(v)) : String(v))} />
        <Tooltip {...tip} formatter={(v: number) => (money ? formatMoney(Number(v), { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : v.toLocaleString())} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color || CHART_COLORS[i]} strokeWidth={2.5} fill={`url(#g-${s.key})`} />)}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarCompare({ data, xKey = "label", series, height = 280, money, stacked }: { data: Record<string, number | string>[]; xKey?: string; series: Series[]; height?: number; money?: boolean; stacked?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -12, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => (money ? formatShortMoney(Number(v)) : String(v))} />
        <Tooltip {...tip} cursor={{ fill: "rgba(37,99,235,.06)" }} formatter={(v: number) => (money ? formatMoney(Number(v), { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : v.toLocaleString())} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color || CHART_COLORS[i]} radius={[6, 6, 0, 0]} stackId={stacked ? "a" : undefined} maxBarSize={36} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LineTrend({ data, xKey = "label", series, height = 280 }: { data: Record<string, number | string>[]; xKey?: string; series: Series[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: -12, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} />
        <Tooltip {...tip} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color || CHART_COLORS[i]} strokeWidth={2.5} dot={false} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, height = 220 }: { data: { name: string; value: number }[]; height?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative w-full sm:w-1/2" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none">
            {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip {...tip} /></PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-xl font-bold">{total.toLocaleString()}</p><p className="text-[10px] uppercase text-muted-foreground">Total</p></div>
      </div>
      <ul className="w-full space-y-2 sm:w-1/2">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />{d.name}</span><span className="font-semibold">{d.value.toLocaleString()} <span className="font-normal text-muted-foreground">({Math.round((d.value / total) * 100)}%)</span></span></li>
        ))}
      </ul>
    </div>
  );
}
