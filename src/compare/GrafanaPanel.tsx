import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dateTime, FieldType, LoadingState, PanelData, toDataFrame } from '@grafana/data';
import { PanelRenderer } from '@grafana/runtime';
import { PanelChrome } from '@grafana/ui';
import { PanelSample } from './data';

const HEIGHT = 230;
const OPTIONS = {
  timeseries: { legend: { showLegend: true, displayMode: 'list', placement: 'bottom' } },
  table: {},
  // 기본 초록색은 실패 건수가 정상처럼 보여서 글자색으로 둬요.
  stat: { colorMode: 'none' },
};

function toPanelData(sample: PanelSample, start: number): PanelData {
  const time = (at: number) => start + at * 1000;
  const percent = { unit: 'percent', min: 0, max: 50 };
  const series =
    sample.type === 'timeseries'
      ? sample.series.map(({ name, points }) =>
          toDataFrame({
            fields: [
              { name: 'Time', type: FieldType.time, values: points.map(([at]) => time(at)) },
              { name, type: FieldType.number, values: points.map(([, value]) => value), config: percent },
            ],
          })
        )
      : sample.type === 'table'
        ? [
            toDataFrame({
              fields: [
                { name: '배포 시각', type: FieldType.time, values: sample.rows.map(([at]) => time(at)) },
                { name: sample.valueName, type: FieldType.string, values: sample.rows.map(([, value]) => value) },
              ],
            }),
          ]
        : [
            toDataFrame({
              fields: [
                { name: sample.title, type: FieldType.number, values: [sample.value], config: { unit: 'none' } },
              ],
            }),
          ];
  const last = sample.type === 'timeseries' ? Math.max(...sample.series.map(({ points }) => points.at(-1)![0])) : 180;
  const from = dateTime(time(-60));
  const to = dateTime(time(last));
  return { state: LoadingState.Done, series, timeRange: { from, to, raw: { from, to } } };
}

/** 예시 데이터를 Grafana에 원래 있는 패널로 그려요. */
export function GrafanaPanel({ sample, start }: { sample: PanelSample; start: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const data = useMemo(() => toPanelData(sample, start), [sample, start]);
  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ height: HEIGHT }}>
      {width > 0 && (
        <PanelChrome title={sample.title} width={width} height={HEIGHT}>
          {(innerWidth, innerHeight) => (
            <PanelRenderer
              key={sample.type}
              pluginId={sample.type}
              title={sample.title}
              data={data}
              width={innerWidth}
              height={innerHeight}
              options={OPTIONS[sample.type]}
              fieldConfig={{ defaults: {}, overrides: [] }}
            />
          )}
        </PanelChrome>
      )}
    </div>
  );
}
