import React, { ChangeEvent, useState } from 'react';
import { lastValueFrom } from 'rxjs';
import { css } from '@emotion/css';
import { AppPluginMeta, GrafanaTheme2, PluginConfigPageProps, PluginMeta } from '@grafana/data';
import { getBackendSrv } from '@grafana/runtime';
import { Button, Field, FieldSet, Input, SecretInput, Switch, useStyles2 } from '@grafana/ui';
import { TELEMETRY_DEFAULTS, TelemetrySettings } from '../../api/telemetry';
import { testIds } from '../testIds';

export type AppPluginSettings = {
  apiUrl?: string;
  /** 백엔드 대신 예시 데이터로 화면을 보여줘요. */
  sampleData?: boolean;
} & Partial<TelemetrySettings>;

type State = {
  // The URL to reach our custom API.
  apiUrl: string;
  // Tells us if the API key secret is set.
  isApiKeySet: boolean;
  // A secret key for our custom API.
  apiKey: string;
  sampleData: boolean;
  prometheusUid: string;
  lokiUid: string;
  dashboardUid: string;
  logRetentionDays: string;
};

export interface AppConfigProps extends PluginConfigPageProps<AppPluginMeta<AppPluginSettings>> {}

const AppConfig = ({ plugin }: AppConfigProps) => {
  const s = useStyles2(getStyles);
  const { enabled, pinned, jsonData, secureJsonFields } = plugin.meta;
  const [state, setState] = useState<State>({
    apiUrl: jsonData?.apiUrl || '',
    apiKey: '',
    sampleData: Boolean(jsonData?.sampleData),
    prometheusUid: jsonData?.prometheusUid || TELEMETRY_DEFAULTS.prometheusUid,
    lokiUid: jsonData?.lokiUid || TELEMETRY_DEFAULTS.lokiUid,
    dashboardUid: jsonData?.dashboardUid || TELEMETRY_DEFAULTS.dashboardUid,
    logRetentionDays: String(jsonData?.logRetentionDays ?? ''),
    isApiKeySet: Boolean(secureJsonFields?.apiKey),
  });

  const isSubmitDisabled = Boolean(!state.apiUrl || (!state.isApiKeySet && !state.apiKey));

  const onResetApiKey = () =>
    setState({
      ...state,
      apiKey: '',
      isApiKeySet: false,
    });

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    setState({
      ...state,
      [event.target.name]: event.target.value.trim(),
    });
  };

  const onSubmit = () => {
    if (isSubmitDisabled) {
      return;
    }

    updatePluginAndReload(plugin.meta.id, {
      enabled,
      pinned,
      jsonData: {
        apiUrl: state.apiUrl,
        sampleData: state.sampleData,
        prometheusUid: state.prometheusUid,
        lokiUid: state.lokiUid,
        dashboardUid: state.dashboardUid,
        logRetentionDays: Number(state.logRetentionDays) || undefined,
      },
      // This cannot be queried later by the frontend.
      // We don't want to override it in case it was set previously and left untouched now.
      secureJsonData: state.isApiKeySet
        ? undefined
        : {
            apiKey: state.apiKey,
          },
    });
  };

  return (
    <form onSubmit={onSubmit}>
      <FieldSet label="API Settings">
        <Field label="API Key" description="A secret key for authenticating to our custom API">
          <SecretInput
            width={60}
            id="config-api-key"
            data-testid={testIds.appConfig.apiKey}
            name="apiKey"
            value={state.apiKey}
            isConfigured={state.isApiKeySet}
            placeholder={'Your secret API key'}
            onChange={onChange}
            onReset={onResetApiKey}
          />
        </Field>

        <Field label="API Url" description="" className={s.marginTop}>
          <Input
            width={60}
            name="apiUrl"
            id="config-api-url"
            data-testid={testIds.appConfig.apiUrl}
            value={state.apiUrl}
            placeholder={`E.g.: http://mywebsite.com/api/v1`}
            onChange={onChange}
          />
        </Field>

        <Field
          label="예시 데이터로 보기"
          description="백엔드 없이 화면을 확인할 때 켜세요. 실제 장애는 표시되지 않아요."
          className={s.marginTop}
        >
          <Switch
            id="config-sample-data"
            value={state.sampleData}
            onChange={(event) => setState({ ...state, sampleData: event.currentTarget.checked })}
          />
        </Field>

        {(
          [
            ['prometheusUid', 'Prometheus UID', '주문 실패율을 읽을 데이터 소스예요.'],
            ['lokiUid', 'Loki UID', '오류 로그를 읽을 데이터 소스예요.'],
            ['dashboardUid', '대시보드 UID', '"대시보드에서 보기"를 누르면 열려요.'],
          ] as const
        ).map(([name, label, description]) => (
          <Field key={name} label={label} description={description} className={s.marginTop}>
            <Input width={60} id={`config-${name}`} name={name} value={state[name]} onChange={onChange} />
          </Field>
        ))}

        <Field
          label="로그 보관 기간(일)"
          description="이보다 오래된 장애에는 로그가 지워졌다고 알려 줘요. 모르면 비워 두세요."
          className={s.marginTop}
        >
          <Input
            width={60}
            type="number"
            min={1}
            id="config-logRetentionDays"
            name="logRetentionDays"
            value={state.logRetentionDays}
            onChange={onChange}
          />
        </Field>

        <div className={s.marginTop}>
          <Button type="submit" data-testid={testIds.appConfig.submit} disabled={isSubmitDisabled}>
            Save API settings
          </Button>
        </div>
      </FieldSet>
    </form>
  );
};

export default AppConfig;

const getStyles = (theme: GrafanaTheme2) => ({
  colorWeak: css`
    color: ${theme.colors.text.secondary};
  `,
  marginTop: css`
    margin-top: ${theme.spacing(3)};
  `,
});

const updatePluginAndReload = async (pluginId: string, data: Partial<PluginMeta<AppPluginSettings>>) => {
  try {
    await updatePlugin(pluginId, data);

    // Reloading the page as the changes made here wouldn't be propagated to the actual plugin otherwise.
    // This is not ideal, however unfortunately currently there is no supported way for updating the plugin state.
    window.location.reload();
  } catch (e) {
    console.error('Error while updating the plugin', e);
  }
};

const updatePlugin = async (pluginId: string, data: Partial<PluginMeta>) => {
  const response = await getBackendSrv().fetch({
    url: `/api/plugins/${pluginId}/settings`,
    method: 'POST',
    data,
  });

  return lastValueFrom(response);
};
