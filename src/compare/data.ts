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
  /** 어떤 상황인지 */
  situation: string;
  /** 쉬운 비유 */
  easy: string;
  grafana: { panel: PanelSample; says: string; missing: string };
  ours: { says: string; rows: Row[]; result: string };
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
    name: '같이 사라지는 기능 알려 주기',
    planned: false,
    question: '되돌리면 멀쩡한 기능도 사라지나요?',
    situation: '새 버전에는 오류도 있지만, 새로 넣은 좋은 기능도 있어요. 이전 버전으로 되돌리면 둘 다 사라져요.',
    easy: '이사하면서 버릴 상자를 열어 보고, 아끼는 물건이 있는지 확인하는 것과 같아요.',
    grafana: {
      panel: { type: 'table', title: '버전 올린 기록', valueName: '버전', rows: DEPLOYS },
      says: '언제 어떤 버전을 올렸는지 보여 줘요.',
      missing: '되돌리면 어떤 기능이 같이 사라지는지는 알 수 없어요.',
    },
    ours: {
      says: '같이 사라질 기능을 미리 알려 줘요.',
      rows: [
        [s.cause, '오류 원인', 'bad'],
        [s.lost, '함께 사라짐', 'bad'],
        ['저장된 자료', '그대로 남음', 'good'],
      ],
      result: '무엇을 잃는지 알고 승인해요.',
    },
    needs: '두 버전 사이의 변경 내용',
  },
  {
    id: 'recheck',
    name: '되돌리기 전에 한 번 더 확인',
    planned: true,
    question: '그사이 팀원이 이미 고쳤다면요?',
    situation: '내가 되돌리기를 승인했어요. 그런데 그사이 팀원이 문제를 고친 새 버전 v1.8.3을 올렸어요.',
    easy: '배달을 시키기 직전에 "밥 이미 해 놨는데 그래도 시킬까?" 하고 물어보는 것과 같아요.',
    grafana: {
      panel: { type: 'table', title: '버전 올린 기록', valueName: '버전', rows: [...DEPLOYS, [150, 'v1.8.3']] },
      says: '새 버전이 올라온 걸 보여 줘요.',
      missing: '승인해 둔 되돌리기를 멈춰야 하는지는 알려 주지 않아요.',
    },
    ours: {
      says: '되돌리기 직전에 다시 보고, 달라졌으면 멈추고 물어봐요.',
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
    name: '한 대만 먼저 되돌려 보기',
    planned: false,
    question: '되돌렸다가 더 나빠지면요?',
    situation: '손님이 많으면 똑같은 서버를 여러 대 켜 둬요. 한꺼번에 되돌렸다가 잘못되면 모든 손님이 피해를 봐요.',
    easy: '국에 소금을 다 넣기 전에 한 그릇만 먼저 간을 보는 것과 같아요.',
    grafana: {
      panel: {
        type: 'timeseries',
        title: '서버별 실패율',
        series: [
          { name: '서버 1', points: [...RISING, [120, 38], [130, 4], [140, 0.3], [180, 0.3]] },
          { name: '서버 2', points: [...RISING, [120, 38], [130, 38], [140, 38], [180, 38]] },
        ],
      },
      says: '서버마다 얼마나 실패하는지 보여 줘요.',
      missing: '나머지 서버도 되돌려도 되는지는 알려 주지 않아요.',
    },
    ours: {
      says: '한 대만 먼저 되돌려 보고, 괜찮을 때만 나머지도 되돌려요.',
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
    name: '정말 고쳐졌는지 확인',
    planned: true,
    question: '이제 손님이 정말 쓸 수 있나요?',
    situation: '되돌리기가 끝났어요. 그런데 그래프가 좋아졌어도 일부 손님은 계속 실패할 수 있어요.',
    easy: '수도를 고친 뒤 물을 직접 틀어 보는 것과 같아요.',
    grafana: {
      panel: {
        type: 'timeseries',
        title: '전체 실패율',
        series: [{ name: '실패율', points: [...RISING, [120, 38], [135, 5], [150, 0.8], [180, 0.8]] }],
      },
      says: '전체 실패율이 내려간 걸 보여 줘요.',
      missing: '아까 실패했던 그 일이 이제 되는지는 알 수 없어요.',
    },
    ours: {
      says: '아까 실패했던 일을 그대로 다시 해 봐요.',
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
    question: '장애 때 실패한 손님은 어떻게 되나요?',
    situation: '서버를 고쳐도 장애 동안 실패한 일은 그대로 남아 있어요.',
    easy: '못 받은 전화를 적어 두고, 다시 건 번호에 줄을 긋는 것과 같아요.',
    grafana: {
      panel: { type: 'stat', title: `실패한 ${s.unit}`, value: s.failed },
      says: '몇 건이 실패했는지 보여 줘요.',
      missing: '어떤 일이 아직 처리되지 않았는지는 알 수 없어요.',
    },
    ours: {
      says: '실패한 일을 하나씩 적어 두고, 처리했는지 표시해요.',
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
    name: '문제 버전 다시 올리면 알리기',
    planned: false,
    question: '문제 있던 버전을 누가 또 올리면요?',
    situation: '어제 v1.8.2에서 장애가 나서 되돌렸어요. 그런데 오늘 누군가 모르고 v1.8.2를 다시 올렸어요.',
    easy: '상한 음식에 표시를 해 둬서 다음 사람이 먹지 않게 하는 것과 같아요.',
    grafana: {
      panel: {
        type: 'table',
        title: '버전 올린 기록',
        valueName: '버전',
        rows: [
          [-2 * DAY, 'v1.8.1'],
          [-DAY - 11, 'v1.8.2'],
          [-DAY + 120, 'v1.8.1'],
          [0, 'v1.8.2'],
        ],
      },
      says: 'v1.8.2가 다시 올라온 걸 보여 줘요.',
      missing: '어제 문제가 된 버전이라는 건 알려 주지 않아요.',
    },
    ours: {
      says: '어제 장애를 낸 버전이라고 담당자에게 바로 알려요.',
      rows: [
        ['방금 올라온 버전', 'v1.8.2'],
        ['어제 기록', '장애를 낸 버전', 'bad'],
        ['담당자 알림', '바로 보냄', 'good'],
      ],
      result: '실패가 쌓이기 전에 알 수 있어요.',
    },
    needs: '장애가 난 버전 기록과 배포 알림',
  },
  {
    id: 'next-check',
    name: '새 버전 올리기 전에 검사',
    planned: false,
    question: '고쳤다는데 또 실패하면요?',
    situation: '팀원이 문제를 고쳤다며 v1.8.4를 올리려고 해요. 정말 고쳐졌는지는 아직 몰라요.',
    easy: '시험에서 틀린 문제를 다음 시험 전에 다시 풀어 보는 것과 같아요.',
    grafana: {
      panel: {
        type: 'timeseries',
        title: 'v1.8.4를 올린 뒤 실패율',
        series: [{ name: '실패율', points: RISING }],
      },
      says: '새 버전을 올린 뒤에 실패율이 오르는 걸 보여 줘요.',
      missing: '올리기 전에는 문제가 남았는지 알 수 없어요.',
    },
    ours: {
      says: '올리기 전에 지난번 실패한 일로 먼저 검사해요.',
      rows: [
        ['올리려는 버전', 'v1.8.4'],
        [`지난번 실패한 ${s.unit} 3건`, '1건 실패', 'bad'],
        ['v1.8.4 올리기', '멈추고 알림', 'good'],
      ],
      result: '같은 장애가 두 번 나지 않게 해요.',
    },
    needs: '배포 전 시험 환경과 실패한 요청 기록',
  },
];
