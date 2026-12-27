import React, { KeyboardEvent, PointerEvent, useId, useLayoutEffect, useRef, useState } from 'react';
import { dateTimeFormat } from '@grafana/data';
import { IncidentDetail, MetricPoint } from '../api/incidents';
import { Styles } from './styles';

const HEIGHT = 190;
const RIGHT = 42;
const TOP = 26;
const BOTTOM = HEIGHT - 26;

export const clock = (at: string | number) => dateTimeFormat(at, { format: 'HH:mm:ss' });

// 주문이 끊긴 구간은 선으로 잇지 않아요. 값이 있던 것처럼 보이면 안 돼요.
const splitByGap = (points: MetricPoint[], gap: number) =>
  points.reduce<MetricPoint[][]>((parts, point) => {
    const last = parts.at(-1);
    if (last && Date.parse(point.at) - Date.parse(last[last.length - 1].at) <= gap) {
      last.push(point);
    } else {
      parts.push([point]);
    }
    return parts;
  }, []);

const valueAt = (points: MetricPoint[], time: number, gap: number): MetricPoint | undefined => {
  const next = points.findIndex((point) => Date.parse(point.at) >= time);
  if (next <= 0) {
    return points[next === 0 ? 0 : points.length - 1];
  }
  const [a, b] = [points[next - 1], points[next]];
  if (Date.parse(b.at) - Date.parse(a.at) > gap && Date.parse(b.at) !== time) {
    return undefined;
  }
  const ratio = (time - Date.parse(a.at)) / (Date.parse(b.at) - Date.parse(a.at) || 1);
  return {
    at: b.at,
    errorRate: a.errorRate + (b.errorRate - a.errorRate) * ratio,
    p95: a.p95 === undefined || b.p95 === undefined ? undefined : a.p95 + (b.p95 - a.p95) * ratio,
  };
};

interface Props {
  metrics: MetricPoint[];
  markers: NonNullable<IncidentDetail['markers']>;
  good: boolean;
  /** 이보다 오래 값이 없으면 선을 끊어요(ms). */
  gap?: number;
  /** 고른 시점(ms). 없으면 가장 최근 값을 보여줘요. */
  selected?: number;
  onSelect: (time?: number) => void;
  styles: Styles;
}

export function RateChart({ metrics, markers, good, gap = Infinity, selected, onSelect, styles }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(640);
  const gradient = useId();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const measure = () => setWidth(element.clientWidth || 640);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const start = Date.parse(metrics[0].at);
  const end = Date.parse(metrics[metrics.length - 1].at);
  const span = Math.max(end - start, 1000);
  const max = Math.max(10, Math.ceil(Math.max(...metrics.map((point) => point.errorRate)) / 20) * 20);
  const x = (time: number) => ((time - start) / span) * (width - RIGHT);
  const y = (rate: number) => BOTTOM - (rate / max) * (BOTTOM - TOP);
  const time = Math.min(end, Math.max(start, selected ?? end));
  const value = valueAt(metrics, time, gap);
  const rate = value ? `실패율 ${value.errorRate.toFixed(1)}%` : '주문이 없어 값이 없어요';
  const color = good ? 'var(--good)' : 'var(--bad)';
  const parts = splitByGap(metrics, gap).map((points) => ({
    left: x(Date.parse(points[0].at)),
    right: x(Date.parse(points[points.length - 1].at)),
    line: points.map((point) => `${x(Date.parse(point.at)).toFixed(1)} ${y(point.errorRate).toFixed(1)}`).join('L'),
  }));
  const shownMarkers = markers.filter(({ at }) => Date.parse(at) >= start && Date.parse(at) <= end);
  const ticks = [0, 0.5, 1].map((ratio) => start + span * ratio);

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onSelect(Math.min(end, Math.max(start, start + ((event.clientX - box.left) / (box.width - RIGHT)) * span)));
  };
  const key = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step) {
      event.preventDefault();
      onSelect(Math.min(end, Math.max(start, time + (step * span) / 40)));
    }
  };

  return (
    <>
      <p aria-live="off" data-testid="chart-value">
        <span className={styles.sub}>{clock(time)}</span>{' '}
        <span className={!value ? styles.sub : good || value.errorRate === 0 ? styles.good : styles.bad}>{rate}</span>{' '}
        {value?.p95 !== undefined && <span className={styles.sub}>응답 p95 {Math.round(value.p95)}ms</span>}
      </p>
      <svg
        ref={ref}
        className={styles.chart}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        height={HEIGHT}
        tabIndex={0}
        role="slider"
        aria-label="주문 실패율 그래프에서 시점 고르기"
        aria-valuemin={start}
        aria-valuemax={end}
        aria-valuenow={time}
        aria-valuetext={`${clock(time)} ${rate}`}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => onSelect()}
        onKeyDown={key}
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.36" />
            <stop offset="1" stopColor={color} stopOpacity="0.04" />
          </linearGradient>
        </defs>
        {[0, max / 2, max].map((rate) => (
          <g key={rate}>
            <path d={`M0 ${y(rate)}H${width - RIGHT}`} stroke="var(--grid)" />
            <text x={width} y={y(rate) + 4} textAnchor="end">
              {rate}%
            </text>
          </g>
        ))}
        {ticks.map((tick, index) => (
          <text key={index} x={x(tick)} y={HEIGHT - 6} textAnchor={['start', 'middle', 'end'][index] as 'start'}>
            {clock(tick)}
          </text>
        ))}
        {shownMarkers.map(({ at, label }, index) => {
          const left = x(Date.parse(at));
          const flip = left > width - RIGHT - 90;
          // 바로 앞 표시와 가까우면 글자가 겹쳐서 한 줄 내려 써요.
          const near = index % 2 === 1 && left - x(Date.parse(shownMarkers[index - 1].at)) < 90;
          return (
            <g key={at + label}>
              <path d={`M${left} 6V${BOTTOM}`} stroke="var(--sub)" strokeDasharray="2 3" />
              <text x={left + (flip ? -5 : 5)} y={near ? TOP + 16 : 14} textAnchor={flip ? 'end' : 'start'}>
                {label}
              </text>
            </g>
          );
        })}
        {parts.map(({ left, right, line }) => (
          <g key={left}>
            <path d={`M${line}L${right} ${BOTTOM}L${left} ${BOTTOM}z`} fill={`url(#${gradient})`} />
            <path d={`M${line}`} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          </g>
        ))}
        {selected !== undefined && <path d={`M${x(time)} ${TOP}V${BOTTOM}`} stroke="var(--ink)" />}
        {value && (
          <circle cx={x(time)} cy={y(value.errorRate)} r="4.5" fill={color} stroke="var(--card)" strokeWidth="2" />
        )}
      </svg>
    </>
  );
}
