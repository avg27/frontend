import React, { useState } from 'react';
import { dateTimeFormat } from '@grafana/data';
import { Incident } from '../api/incidents';
import { ToneIcon } from './Icons';
import { isClosed, STATUS_OPTIONS, statusOf } from './status';
import { Styles } from './styles';

const PERIODS = [
  { value: '1', label: '최근 24시간' },
  { value: '7', label: '최근 7일' },
  { value: '30', label: '최근 30일' },
];

interface Props {
  incidents: Incident[];
  selectedId?: number;
  onSelect: (id: number) => void;
  /** 목록을 마지막으로 받은 시각(ms) */
  now: number;
  styles: Styles;
}

export function IncidentSidebar({ incidents, selectedId, onSelect, now, styles }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState({ service: '', environment: '', period: '', status: '' });
  const values = (key: 'service' | 'environment') =>
    [...new Set(incidents.map((incident) => incident[key]))].sort().map((value) => ({ value, label: value }));
  const used = Object.values(filter).filter(Boolean).length;

  const shown = incidents
    .filter(
      (incident) =>
        (!filter.service || incident.service === filter.service) &&
        (!filter.environment || incident.environment === filter.environment) &&
        (!filter.status || incident.status === filter.status) &&
        (!filter.period || now - Date.parse(incident.startedAt) <= Number(filter.period) * 86_400_000) &&
        `${incident.id} ${incident.title ?? ''} ${incident.alertName} ${incident.service}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
    )
    // 진행 중인 장애가 먼저 나와요. (FR-UI-01)
    .sort(
      (a, b) =>
        Number(isClosed(a.status)) - Number(isClosed(b.status)) || Date.parse(b.startedAt) - Date.parse(a.startedAt)
    );

  const select = (key: keyof typeof filter, label: string, options: Array<{ value: string; label: string }>) => (
    <label>
      {label}
      <select value={filter[key]} onChange={(event) => setFilter({ ...filter, [key]: event.target.value })}>
        <option value="">전체</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <nav className={styles.side} aria-label="장애 목록">
      <input
        type="search"
        className={styles.field}
        placeholder="장애 검색"
        aria-label="장애 검색"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <details className={styles.filters}>
        <summary>{used ? `필터 ${used}개 적용` : '필터'}</summary>
        {select('service', '서비스', values('service'))}
        {select('environment', '환경', values('environment'))}
        {select('period', '기간', PERIODS)}
        {select('status', '상태', STATUS_OPTIONS)}
      </details>
      <div className={styles.list}>
        {shown.map((incident) => {
          const { label, tone } = statusOf(incident.status);
          return (
            <button
              key={incident.id}
              type="button"
              className={styles.item}
              aria-current={incident.id === selectedId || undefined}
              onClick={() => onSelect(incident.id)}
            >
              <span className={styles.icon} data-tone={tone}>
                <ToneIcon tone={tone} />
              </span>
              <span>
                <b>{incident.title ?? incident.alertName}</b>
                <small>
                  {label}, {dateTimeFormat(incident.startedAt, { format: 'M월 D일 HH:mm' })}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      {!shown.length && <p className={styles.sub}>조건에 맞는 장애가 없어요.</p>}
    </nav>
  );
}
