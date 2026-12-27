/** 차별점 비교 화면의 예시 데이터예요. 숫자와 이름은 모두 지어낸 값이에요. */
export interface Scenario {
  id: string;
  name: string;
  /** 장애로 실패한 일 */
  failing: string;
  unit: string;
  cause: string;
  lost: string;
  /** 복구 확인에 다시 보내는 요청. 마지막 것은 또 실패해요. */
  retries: [string, string, string];
  failed: number;
  resolved: number;
  /** 처리가 필요한 기록의 번호 */
  records: string[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'shop',
    name: '쇼핑몰',
    failing: '쿠폰 없는 주문',
    unit: '주문',
    cause: '할인 계산 수정',
    lost: '배송비 안내 추가',
    retries: ['원두 500g 주문', '머그컵 주문', '드립백 주문'],
    failed: 38,
    resolved: 35,
    records: ['주문 2071', '주문 2074', '주문 2080'],
  },
  {
    id: 'clinic',
    name: '병원 예약',
    failing: '보험 없는 예약',
    unit: '예약',
    cause: '보험 계산 수정',
    lost: '예약 알림 문자 추가',
    retries: ['내과 예약', '치과 예약', '안과 예약'],
    failed: 20,
    resolved: 17,
    records: ['예약 512', '예약 518', '예약 523'],
  },
  {
    id: 'signup',
    name: '회원가입',
    failing: '추천인 없는 가입',
    unit: '가입',
    cause: '추천인 적립 수정',
    lost: '휴대폰 인증 추가',
    retries: ['이메일 가입', '휴대폰 가입', '단체 가입'],
    failed: 50,
    resolved: 47,
    records: ['가입 신청 904', '가입 신청 911', '가입 신청 917'],
  },
];

type Tone = 'good' | 'bad' | 'plain';
export type Row = [name: string, value: string, tone?: Tone];

/** Grafana 패널에 넣는 자료. at은 장애가 시작된 뒤 지난 초예요. */
export type PanelSample =
  | { type: 'timeseries'; title: string; series: Array<{ name: string; points: Array<[at: number, value: number]> }> }
  | { type: 'table'; title: string; valueName: string; rows: Array<[at: number, value: string]> }
  | { type: 'stat'; title: string; value: number };

export interface Feature {
  id: string;
  name: string;
  planned: boolean;
  question: string;
  grafana: { panel: PanelSample; seen: string; missing: string };
  ours: { rows: Row[]; result: string };
  needs: string;
}

const DAY = 86_400;
const RISING: Array<[number, number]> = [
  [-60, 0.2],
  [0, 0.2],
  [10, 14],
  [25, 34],
  [35, 38],
];
const DEPLOYS: Array<[number, string]> = [
  [-DAY, 'v1.8.1'],
  [-11, 'v1.8.2'],
];

export const getFeatures = (s: Scenario): Feature[] => [
  {
    id: 'lost',
    name: '함께 사라지는 것 보기',
    planned: false,
    question: '되돌리면 오류 말고 또 무엇이 사라지나요?',
    grafana: {
      panel: { type: 'table', title: '배포 기록', valueName: '버전', rows: DEPLOYS },
      seen: '언제 어떤 버전을 배포했는지',
      missing: '되돌리면 같이 사라지는 기능',
    },
    ours: {
      rows: [
        [s.cause, '오류 원인', 'bad'],
        [s.lost, '함께 사라짐', 'bad'],
        ['DB 구조', '바뀐 것 없음', 'good'],
      ],
      result: '무엇을 잃는지 알고 승인해요.',
    },
    needs: '두 버전 사이의 변경 내용',
  },
  {
    id: 'recheck',
    name: '되돌리기 직전에 확인',
    planned: true,
    question: '승인한 뒤 새 버전이 올라오면 어떻게 되나요?',
    grafana: {
      panel: { type: 'table', title: '배포 기록', valueName: '버전', rows: [...DEPLOYS, [150, 'v1.8.3']] },
      seen: '새 버전 v1.8.3이 올라온 것',
      missing: '이미 승인한 되돌리기를 멈춰야 하는지',
    },
    ours: {
      rows: [
        ['승인할 때 본 버전', 'v1.8.2'],
        ['지금 버전', 'v1.8.3', 'bad'],
        ['되돌리기', '멈추고 다시 물어봄', 'good'],
      ],
      result: '방금 올라온 v1.8.3을 실수로 지우지 않아요.',
    },
    needs: '지금 배포된 버전',
  },
  {
    id: 'one-server',
    name: '한 대만 먼저 되돌리기',
    planned: false,
    question: '되돌렸다가 더 나빠지면 어떡하나요?',
    grafana: {
      panel: {
        type: 'timeseries',
        title: '서버별 실패율',
        series: [
          { name: '서버 1', points: [...RISING, [120, 38], [130, 4], [140, 0.3], [180, 0.3]] },
          { name: '서버 2', points: [...RISING, [120, 38], [130, 38], [140, 38], [180, 38]] },
        ],
      },
      seen: '서버마다 실패율이 어떻게 다른지',
      missing: '나머지 서버도 되돌려도 되는지',
    },
    ours: {
      rows: [
        ['서버 1 되돌리기', '완료', 'good'],
        [`서버 1에서 ${s.unit} 3번`, '모두 통과', 'good'],
        ['서버 2 되돌리기', '이제 시작'],
      ],
      result: '서버 1이 괜찮을 때만 서버 2도 되돌려요.',
    },
    needs: '서버 두 대 이상. 지금 예시 서비스는 한 대예요',
  },
  {
    id: 'verify',
    name: '실패했던 일로 복구 확인',
    planned: true,
    question: `이제 ${s.failing}도 정말 되나요?`,
    grafana: {
      panel: {
        type: 'timeseries',
        title: '전체 실패율',
        series: [{ name: '실패율', points: [...RISING, [120, 38], [135, 5], [150, 0.8], [180, 0.8]] }],
      },
      seen: '전체 실패율이 내려간 것',
      missing: '실패했던 바로 그 요청이 이제 되는지',
    },
    ours: {
      rows: [
        [s.retries[0], '통과', 'good'],
        [s.retries[1], '통과', 'good'],
        [s.retries[2], '또 실패', 'bad'],
      ],
      result: '하나라도 실패하면 복구로 표시하지 않아요.',
    },
    needs: '실패한 요청을 안전하게 다시 보내는 방법',
  },
  {
    id: 'record',
    name: '실패한 일 기록하기',
    planned: false,
    question: '장애 동안 실패한 일은 어떻게 됐나요?',
    grafana: {
      panel: { type: 'stat', title: `실패한 ${s.unit}`, value: s.failed },
      seen: '몇 건이 실패했는지',
      missing: '하나씩 처리됐는지',
    },
    ours: {
      rows: [
        ['실패한 기록', `${s.failed}건`],
        ['다시 해서 해결됨', `${s.resolved}건`, 'good'],
      ],
      result: '',
    },
    needs: '실패한 요청의 번호. 이름과 연락처는 남기지 않아요',
  },
  {
    id: 'redeploy',
    name: '문제 버전 다시 배포하면 알리기',
    planned: false,
    question: '문제 버전을 누가 또 배포하면요?',
    grafana: {
      panel: {
        type: 'table',
        title: '배포 기록',
        valueName: '버전',
        rows: [
          [-2 * DAY, 'v1.8.1'],
          [-DAY - 11, 'v1.8.2'],
          [-DAY + 120, 'v1.8.1'],
          [0, 'v1.8.2'],
        ],
      },
      seen: '다음 날 v1.8.2가 배포된 것',
      missing: 'v1.8.2가 어제 장애를 낸 버전이라는 것',
    },
    ours: {
      rows: [
        ['방금 배포된 버전', 'v1.8.2'],
        ['지난 기록', '어제 장애를 낸 버전', 'bad'],
        ['담당자 알림', '바로 보냄', 'good'],
      ],
      result: '실패가 쌓이기 전에 알 수 있어요.',
    },
    needs: '장애가 난 버전 기록과 배포 알림',
  },
  {
    id: 'next-check',
    name: '다음 배포 전에 다시 검사',
    planned: false,
    question: '고친 버전에서 같은 장애가 또 나지 않을까요?',
    grafana: {
      panel: {
        type: 'timeseries',
        title: 'v1.8.4 배포 뒤 실패율',
        series: [{ name: '실패율', points: RISING }],
      },
      seen: '배포한 뒤에 실패율이 오르는 것',
      missing: '배포하기 전에 같은 문제가 남아 있는지',
    },
    ours: {
      rows: [
        ['검사할 버전', 'v1.8.4'],
        [`지난번 실패한 ${s.unit} 3건`, '1건 실패', 'bad'],
        ['배포', '하기 전에 알림', 'good'],
      ],
      result: '지난 장애가 다음 배포의 검사 항목이 돼요.',
    },
    needs: '배포 전 시험 환경과 실패한 요청 기록',
  },
];
