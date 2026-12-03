import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { getBasePath } from './router.tsx';
import {
  KOREA_SIDO_LIST,
  KOREA_SIGUNGUS_BY_SIDO,
  generateKoreaAddressDataset,
  generateKoreaRoadAndJibunDatasets,
} from '../server/koreaAddresses.ts';
import {
  SCHEDULE_GEN_MODULE_STORAGE_KEY,
  SCHEDULE_GEN_MODULE_SYNC_KEY,
  normalizeScheduleGenerationModuleConfig,
  loadScheduleGenerationModuleFromStorage,
  saveScheduleGenerationModuleToStorage,
  getEnabledModuleFlags,
} from './utils/scheduleGenerationModule.ts';
import {
  resolveCropAgronomicProfile,
  computeCropExpectedHarvestDate,
} from './utils/cropAgronomicProfiles.ts';

let cachedKoreaAddresses: ReturnType<typeof generateKoreaAddressDataset> | null = null;
function getKoreaAddressesCache() {
  if (!cachedKoreaAddresses) {
    cachedKoreaAddresses = generateKoreaAddressDataset();
  }
  return cachedKoreaAddresses;
}

let cachedRoadAndJibun: ReturnType<typeof generateKoreaRoadAndJibunDatasets> | null = null;
function getRoadAndJibunCache() {
  if (!cachedRoadAndJibun) {
    cachedRoadAndJibun = generateKoreaRoadAndJibunDatasets();
  }
  return cachedRoadAndJibun;
}

if (typeof window !== 'undefined') {
  const host = window.location.hostname.toLowerCase();
  const isStaticHost =
    host.endsWith('vercel.app') ||
    host.endsWith('github.io') ||
    (host !== 'localhost' && host !== '127.0.0.1' && !host.endsWith('.tmp.now'));

  const origFetch = window.fetch.bind(window);
  let snapshotPromise: Promise<any> | null = null;
  let cachedImageMap: Record<string, string> = {};

  const OVERVIEW_STORAGE_KEY = 'hanfarm_static_overview_v1';
  const CULT_STAGE_CODES_STORAGE_KEY = 'hanfarm_cultivation_stage_basic_codes_v1';
  const MYPAGE_STORAGE_KEY = 'hanfarm_static_mypage_v1';
  const MEMBERS_STORAGE_KEY = 'hanfarm_static_members_v1';
  const DELETED_CAT_CODES_KEY = 'hanfarm_deleted_category_codes_v1';
  const CAT_PURGE_MIGRATION_KEY = 'hanfarm_cat_test_purged_v2';

  const DEFAULT_CULTIVATION_STAGE_BASIC_CODES = [
    {
      stage_code: 'CSTG-CABBAGE-01',
      group_id: 'GRP-LEAF',
      group_name: '엽채류 (잎채소)',
      crop_id: 'CRP-CABBAGE',
      crop_name: '배추',
      stage_order: 1,
      stage_name: '활착기',
      description: '본밭 정식 및 새 뿌리가 토양에 내려 초기 뿌리내림·활착이 이루어지는 기간 (SCH-01~08 연동)',
      stage_color: '#0d9488',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CABBAGE-02',
      group_id: 'GRP-LEAF',
      group_name: '엽채류 (잎채소)',
      crop_id: 'CRP-CABBAGE',
      crop_name: '배추',
      stage_order: 2,
      stage_name: '외엽 신장기',
      description: '1차 웃거름 시비 및 바깥잎(외엽) 수와 엽면적이 왕성하게 확장되는 기간 (SCH-09~10 연동)',
      stage_color: '#22a559',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CABBAGE-03',
      group_id: 'GRP-LEAF',
      group_name: '엽채류 (잎채소)',
      crop_id: 'CRP-CABBAGE',
      crop_name: '배추',
      stage_order: 3,
      stage_name: '결구기',
      description: '속잎이 포개지며 배추 통(결구)이 차오르고 2차 추비·칼슘 및 병해충 방제가 집중되는 기간 (SCH-11~14 연동)',
      stage_color: '#16a34a',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CABBAGE-04',
      group_id: 'GRP-LEAF',
      group_name: '엽채류 (잎채소)',
      crop_id: 'CRP-CABBAGE',
      crop_name: '배추',
      stage_order: 4,
      stage_name: '수확적기',
      description: '목표 적산온도(PGDD) 도달 및 결구 충실도 확인 후 본 수확·예건·저장을 수행하는 기간 (SCH-15~16 연동)',
      stage_color: '#d96b38',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CUCUMBER-01',
      group_id: 'GRP-FRUIT',
      group_name: '과채류 (열매채소)',
      crop_id: 'CRP-CUCUMBER',
      crop_name: '오이',
      stage_order: 1,
      stage_name: '활착기',
      description: '오이 모종 본밭 정식 후 초기 뿌리 활착 및 주지(원줄기) 생장이 시작되는 기간 (SCH-01~08 연동)',
      stage_color: '#0d9488',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CUCUMBER-02',
      group_id: 'GRP-FRUIT',
      group_name: '과채류 (열매채소)',
      crop_id: 'CRP-CUCUMBER',
      crop_name: '오이',
      stage_order: 2,
      stage_name: '영양생장기',
      description: '덩굴 유인 줄매기, 하엽·곁순(측지) 정리 및 1차 추비로 초세를 확보하는 기간 (SCH-09~10 연동)',
      stage_color: '#22a559',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CUCUMBER-03',
      group_id: 'GRP-FRUIT',
      group_name: '과채류 (열매채소)',
      crop_id: 'CRP-CUCUMBER',
      crop_name: '오이',
      stage_order: 3,
      stage_name: '개화/결실기',
      description: '마디별 암꽃 개화·수정·착과 및 과실 비대, 노균병·흰가루병 집중 방제 기간 (SCH-11~14 연동)',
      stage_color: '#16a34a',
      updated_at: '2026-11-25 00:00:00',
    },
    {
      stage_code: 'CSTG-CUCUMBER-04',
      group_id: 'GRP-FRUIT',
      group_name: '과채류 (열매채소)',
      crop_id: 'CRP-CUCUMBER',
      crop_name: '오이',
      stage_order: 4,
      stage_name: '수확기',
      description: '출하 규격에 도달한 오이 과실의 연속 적기 수확 및 선별·포장 출하 기간 (SCH-15~16 연동)',
      stage_color: '#d96b38',
      updated_at: '2026-11-25 00:00:00',
    },
  ];

  const DEFAULT_STANDARD_CROPS = [
    {
      crop_id: 'CRP-POTATO',
      group_id: 'GRP-FOOD',
      crop_name: '감자',
      scientific_name: 'Solanum tuberosum',
      description: '특허 대표 예시 작물 (필요유효적산온도 1,000℃, 생육적온 14~23℃)',
      min_temp: 5,
      max_temp: 25,
      opt_temp: '15~20',
      planting_type: '씨',
      germination_temp: '15~20',
      is_active: 1,
    },
    {
      crop_id: 'CRP-SWEETPOTATO',
      group_id: 'GRP-FOOD',
      crop_name: '고구마',
      scientific_name: 'Ipomoea batatas',
      description: '고온성 구황·식량작물 (생육적온 20~28℃, 배수 양호 토양 적합)',
      min_temp: 12,
      max_temp: 35,
      opt_temp: '20~28',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-BEAN',
      group_id: 'GRP-FOOD',
      crop_name: '콩',
      scientific_name: 'Glycine max',
      description: '두류 대표 식량작물 (생육적온 20~25℃, 적정발아 20~25℃)',
      min_temp: 10,
      max_temp: 32,
      opt_temp: '20~25',
      planting_type: '씨',
      germination_temp: '20~25',
      is_active: 1,
    },
    {
      crop_id: 'CRP-CABBAGE',
      group_id: 'GRP-LEAF',
      crop_name: '배추',
      scientific_name: 'Brassica rapa subsp. pekinensis',
      description: '첨부 설계도(도1~도4) 대표 작물 (정식→활착→결구→수확 단계별 PGDD 관리)',
      min_temp: 5,
      max_temp: 25,
      opt_temp: '15~20',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-SPR-CABBAGE',
      group_id: 'GRP-LEAF',
      crop_name: '봄배추',
      scientific_name: 'Brassica rapa subsp. pekinensis',
      description: '봄 노지 및 터널재배용 내추대성 배추 (생육적온 15~20℃)',
      min_temp: 5,
      max_temp: 25,
      opt_temp: '15~20',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-WIN-CABBAGE',
      group_id: 'GRP-LEAF',
      crop_name: '월동배추',
      scientific_name: 'Brassica rapa subsp. pekinensis',
      description: '난지형 노지 월동배추 (내한성·구비대 우수)',
      min_temp: 2,
      max_temp: 24,
      opt_temp: '15~20',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-LETTUCE',
      group_id: 'GRP-LEAF',
      crop_name: '상추',
      scientific_name: 'Lactuca sativa',
      description: '엽채류 대표 단기 수확 작물 (생육적온 15~20℃, 고온기 추대 주의)',
      min_temp: 5,
      max_temp: 25,
      opt_temp: '15~20',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-SPINACH',
      group_id: 'GRP-LEAF',
      crop_name: '시금치',
      scientific_name: 'Spinacia oleracea',
      description: '저온성 엽채류 대표 작물 (생육적온 15~20℃, 내한성 강함)',
      min_temp: 4,
      max_temp: 25,
      opt_temp: '15~20',
      planting_type: '씨',
      germination_temp: '15~20',
      is_active: 1,
    },
    {
      crop_id: 'CRP-GARLIC',
      group_id: 'GRP-SPICE',
      crop_name: '마늘',
      scientific_name: 'Allium sativum',
      description: '특허 [0100] 대표 월동작물 (가을 파종 후 겨울 월동, 봄 수확)',
      min_temp: 3,
      max_temp: 25,
      opt_temp: '18~20',
      planting_type: '씨',
      germination_temp: '15~20',
      is_active: 1,
    },
    {
      crop_id: 'CRP-ONION',
      group_id: 'GRP-SPICE',
      crop_name: '양파',
      scientific_name: 'Allium cepa',
      description: '특허 [0100] 노지 월동작물 (저온장해 예외/조절 파라미터 적용)',
      min_temp: 4,
      max_temp: 26,
      opt_temp: '15~20',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-PEPPER',
      group_id: 'GRP-SPICE',
      crop_name: '고추',
      scientific_name: 'Capsicum annuum',
      description: '노지 조숙/보통재배 및 병해충(탄저병·역병) 기후예측 방제 핵심 작물',
      min_temp: 13,
      max_temp: 32,
      opt_temp: '23~28',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-GREENONION',
      group_id: 'GRP-SPICE',
      crop_name: '대파',
      scientific_name: 'Allium fistulosum',
      description: '연중 수요가 높은 양념채소 (생육적온 15~22℃, 북주기 및 배수 관리 핵심)',
      min_temp: 5,
      max_temp: 28,
      opt_temp: '15~22',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-RADISH',
      group_id: 'GRP-ROOT',
      crop_name: '무',
      scientific_name: 'Raphanus sativus',
      description: '특허 [0046] 최저한계온도 8℃ 적용 대표 근채류',
      min_temp: 8,
      max_temp: 26,
      opt_temp: '17~20',
      planting_type: '씨',
      germination_temp: '15~25',
      is_active: 1,
    },
    {
      crop_id: 'CRP-CARROT',
      group_id: 'GRP-ROOT',
      crop_name: '당근',
      scientific_name: 'Daucus carota',
      description: '심경 및 균일 수분 관리가 중요한 근채류 (생육적온 18~21℃)',
      min_temp: 7,
      max_temp: 27,
      opt_temp: '18~21',
      planting_type: '씨',
      germination_temp: '15~25',
      is_active: 1,
    },
    {
      crop_id: 'CRP-CUCUMBER',
      group_id: 'GRP-FRUIT',
      crop_name: '오이',
      scientific_name: 'Cucumis sativus',
      description: '덩굴성 과채류 대표 작물 (생육적온 20~26℃, 연속 착과·추비 관리)',
      min_temp: 12,
      max_temp: 32,
      opt_temp: '20~26',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-TOMATO',
      group_id: 'GRP-FRUIT',
      crop_name: '토마토',
      scientific_name: 'Solanum lycopersicum',
      description: '광합성 및 칼슘·붕소 관리가 중요한 과채류 (생육적온 20~27℃)',
      min_temp: 10,
      max_temp: 32,
      opt_temp: '20~27',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-WATERMELON',
      group_id: 'GRP-FRUIT',
      crop_name: '수박',
      scientific_name: 'Citrullus lanatus',
      description: '고온·강광성 과채류 (생육적온 23~28℃, 당도·착과 관리 핵심)',
      min_temp: 13,
      max_temp: 35,
      opt_temp: '23~28',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
    {
      crop_id: 'CRP-MELON',
      group_id: 'GRP-FRUIT',
      crop_name: '참외',
      scientific_name: 'Cucumis melo var. makuwa',
      description: '고당도 포복성 과채류 (생육적온 22~28℃, 환기·흰가루병 관리)',
      min_temp: 13,
      max_temp: 35,
      opt_temp: '22~28',
      planting_type: '모종',
      germination_temp: '',
      is_active: 1,
    },
  ];

  const DEFAULT_STANDARD_CULTIVARS = [
    { cultivar_id: 'CV-BRM3', crop_id: 'CRP-CABBAGE', cultivar_name: '불암3호', maturity_type: '중생종', avg_growth_days: 77, characteristics: '결구력이 우수하고 재배 안정성이 뛰어난 가을배추 표준 품종', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-BRMP', crop_id: 'CRP-CABBAGE', cultivar_name: '불암플러스', maturity_type: '중만생종', avg_growth_days: 80, characteristics: '구형과 결구 충실도가 강화된 가을 김장배추 품종', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-HPRG', crop_id: 'CRP-CABBAGE', cultivar_name: '휘파람골드', maturity_type: '중생종', avg_growth_days: 78, characteristics: '뿌리혹병 내병성 및 고소한 맛이 우수한 가을배추 품종', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-HWANGGEUM', crop_id: 'CRP-CABBAGE', cultivar_name: '황금배추(원교20044호)', maturity_type: '중생종', avg_growth_days: 78, characteristics: '속잎이 노란 황금빛을 띠고 베타카로틴·루테인 함량과 고소한 맛·결구력이 우수한 기능성 가을배추 품종 (원교20044호)', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-CMGA', crop_id: 'CRP-CABBAGE', cultivar_name: '청명가을', maturity_type: '중생종', avg_growth_days: 76, characteristics: '가을 직파 및 정식 겸용 내병성 배추 품종', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-CHUNGWANG', crop_id: 'CRP-CABBAGE', cultivar_name: '춘광', maturity_type: '조생종', avg_growth_days: 65, characteristics: '봄재배 및 터널재배용 내추대성 배추 품종', min_temp: 5, max_temp: 25, opt_temp: '15~20', planting_type: '모종', germination_temp: '' },
    { cultivar_id: 'CV-SPR-CG', crop_id: 'CRP-SPR-CABBAGE', cultivar_name: '춘광', maturity_type: '조생종', avg_growth_days: 65, characteristics: '저온기 추대에 강하고 결구가 빠른 봄배추 대표 품종' },
    { cultivar_id: 'CV-HAENAM1', crop_id: 'CRP-WIN-CABBAGE', cultivar_name: '해남1호', maturity_type: '만생종', avg_growth_days: 110, characteristics: '내한성과 월동 저장성이 뛰어난 월동배추 대표 품종' },
    { cultivar_id: 'CV-DONGPUNG', crop_id: 'CRP-WIN-CABBAGE', cultivar_name: '동풍', maturity_type: '만생종', avg_growth_days: 115, characteristics: '저온 구비대력과 내한성이 우수한 월동배추 품종' },
    { cultivar_id: 'CV-CHEONGCHIMA', crop_id: 'CRP-LETTUCE', cultivar_name: '청치마상추', maturity_type: '조생종', avg_growth_days: 45, characteristics: '잎이 부드럽고 수확 기간이 긴 대표 잎상추 품종' },
    { cultivar_id: 'CV-JEOKCHIMA', crop_id: 'CRP-LETTUCE', cultivar_name: '적치마상추', maturity_type: '조생종', avg_growth_days: 45, characteristics: '안토시아닌 색소 발현과 감칠맛이 뛰어난 적상추 품종' },
    { cultivar_id: 'CV-POHANGCHO', crop_id: 'CRP-SPINACH', cultivar_name: '포항초 (재래종)', maturity_type: '중생종', avg_growth_days: 60, characteristics: '노지 월동 및 가을재배용 내한성·당도 우수 품종' },
    { cultivar_id: 'CV-ALLSEASON-SP', crop_id: 'CRP-SPINACH', cultivar_name: '사계절시금치', maturity_type: '조생종', avg_growth_days: 48, characteristics: '봄·가을 내추대성이 우수하고 생육이 빠른 시금치 품종' },
    { cultivar_id: 'CV-NAMDO', crop_id: 'CRP-GARLIC', cultivar_name: '남도마늘', maturity_type: '조생종', avg_growth_days: 210, characteristics: '난지형 월동 대표 품종, 구비대 빠름' },
    { cultivar_id: 'CV-DAESEO', crop_id: 'CRP-GARLIC', cultivar_name: '대서마늘', maturity_type: '중만생종', avg_growth_days: 225, characteristics: '다수확 대과종 난지형 마늘' },
    { cultivar_id: 'CV-HONGSAN', crop_id: 'CRP-GARLIC', cultivar_name: '홍산마늘', maturity_type: '중생종', avg_growth_days: 215, characteristics: '전국(한지·난지 겸용) 재배 가능한 농촌진흥청 육성 기능성 마늘 품종' },
    { cultivar_id: 'CV-PRK', crop_id: 'CRP-PEPPER', cultivar_name: 'PR탄탄대군', maturity_type: '중생종', avg_growth_days: 140, characteristics: '복합 내병성 노지 고추 품종' },
    { cultivar_id: 'CV-KALATAN', crop_id: 'CRP-PEPPER', cultivar_name: '칼라탄', maturity_type: '중생종', avg_growth_days: 135, characteristics: '칼라병(TSWV)·탄저병 복합내병성 다수확 고추 품종' },
    { cultivar_id: 'CV-K1-ONION', crop_id: 'CRP-ONION', cultivar_name: '케이원', maturity_type: '중만생종', avg_growth_days: 220, characteristics: '구형이 균일하고 장기 저장성이 우수한 중만생 양파 품종' },
    { cultivar_id: 'CV-SINGIRU', crop_id: 'CRP-ONION', cultivar_name: '신기루', maturity_type: '조생종', avg_growth_days: 195, characteristics: '비대 속도가 빠르고 추대에 안정적인 조생종 양파 품종' },
    { cultivar_id: 'CV-KKAMANBOSEOK', crop_id: 'CRP-GREENONION', cultivar_name: '까만보석', maturity_type: '중생종', avg_growth_days: 120, characteristics: '연백부가 길고 내서·내한성이 우수한 외대파 대표 품종' },
    { cultivar_id: 'CV-SUMI', crop_id: 'CRP-POTATO', cultivar_name: '수미 (Superior)', maturity_type: '중생종', avg_growth_days: 100, characteristics: '특허 도 7 대표 품종, 생육일수 95~110일, 고온·집중호우 민감' },
    { cultivar_id: 'CV-DUBAEK', crop_id: 'CRP-POTATO', cultivar_name: '두백', maturity_type: '만생종', avg_growth_days: 115, characteristics: '전분 함량 우수, 생육일수 110일 이상 만생종' },
    { cultivar_id: 'CV-SEOLBONG', crop_id: 'CRP-POTATO', cultivar_name: '설봉', maturity_type: '조생종', avg_growth_days: 88, characteristics: '조기 수확 가능 조생종 (80~95일), 고온 적응성 개선' },
    { cultivar_id: 'CV-BENIHARUKA', crop_id: 'CRP-SWEETPOTATO', cultivar_name: '베니하루카 (꿀고구마)', maturity_type: '중생종', avg_growth_days: 125, characteristics: '저장 후 당도가 매우 높고 상품성이 뛰어난 꿀고구마 품종' },
    { cultivar_id: 'CV-HOPUNGMI', crop_id: 'CRP-SWEETPOTATO', cultivar_name: '호풍미', maturity_type: '중생종', avg_growth_days: 120, characteristics: '덩굴쪼김병 저항성과 다수확성을 갖춘 국산 호박고구마 품종' },
    { cultivar_id: 'CV-DAEWON', crop_id: 'CRP-BEAN', cultivar_name: '대원콩', maturity_type: '중만생종', avg_growth_days: 115, characteristics: '알이 굵고 기계수확에 적합한 장류·두부용 대표 콩 품종' },
    { cultivar_id: 'CV-SEONYU', crop_id: 'CRP-BEAN', cultivar_name: '선유콩', maturity_type: '중생종', avg_growth_days: 105, characteristics: '내도복성과 수량성이 우수한 다수확 콩 품종' },
    { cultivar_id: 'CV-CHEONGA', crop_id: 'CRP-RADISH', cultivar_name: '청아무', maturity_type: '중생종', avg_growth_days: 70, characteristics: '가을 김장용 대표 무 품종, 기준온도 8℃ 적용' },
    { cultivar_id: 'CV-GWANDONG', crop_id: 'CRP-RADISH', cultivar_name: '관동여름무', maturity_type: '조생종', avg_growth_days: 62, characteristics: '고온기 내서성과 근형 균일도가 뛰어난 여름·초가을 무 품종' },
    { cultivar_id: 'CV-SINHEUKJEON', crop_id: 'CRP-CARROT', cultivar_name: '신흑전5촌', maturity_type: '중생종', avg_growth_days: 95, characteristics: '근색이 선명하고 열근이 적은 봄·가을 당근 대표 품종' },
    { cultivar_id: 'CV-BAEKDADAGI', crop_id: 'CRP-CUCUMBER', cultivar_name: '백다다기오이', maturity_type: '조생종', avg_growth_days: 75, characteristics: '마디성 착과력이 뛰어나고 수량성이 높은 대표 백다다기 오이 품종' },
    { cultivar_id: 'CV-CHWICHEONG', crop_id: 'CRP-CUCUMBER', cultivar_name: '취청오이', maturity_type: '중생종', avg_growth_days: 80, characteristics: '과육이 아삭하고 향이 진한 청오이 품종' },
    { cultivar_id: 'CV-DOTAERANG', crop_id: 'CRP-TOMATO', cultivar_name: '도태랑토마토', maturity_type: '중생종', avg_growth_days: 95, characteristics: '과육이 단단하고 당산비가 조화로운 완숙토마토 대표 품종' },
    { cultivar_id: 'CV-DAECHU-TOM', crop_id: 'CRP-TOMATO', cultivar_name: '대추방울토마토', maturity_type: '조생종', avg_growth_days: 85, characteristics: '고당도·내열과성이 우수한 다수확 대추형 방울토마토 품종' },
    { cultivar_id: 'CV-SPEED-WM', crop_id: 'CRP-WATERMELON', cultivar_name: '스피드꿀수박', maturity_type: '중생종', avg_growth_days: 95, characteristics: '착과력이 안정적이고 당도가 높은 고품질 수박 품종' },
    { cultivar_id: 'CV-OBOK-MELON', crop_id: 'CRP-MELON', cultivar_name: '오복꿀참외', maturity_type: '중생종', avg_growth_days: 90, characteristics: '과피색이 선명하고 아삭한 식감과 당도가 우수한 참외 품종' },
  ];

  const ensureCompleteCropsAndCultivars = (ov: any) => {
    if (!ov) return;
    const cropMap = new Map<string, any>();
    for (const defC of DEFAULT_STANDARD_CROPS) {
      cropMap.set(defC.crop_id, { ...defC });
    }
    if (Array.isArray(ov.crops)) {
      for (const curC of ov.crops) {
        if (!curC?.crop_id) continue;
        const base = cropMap.get(curC.crop_id) || {};
        cropMap.set(curC.crop_id, { ...base, ...curC });
      }
    }
    ov.crops = Array.from(cropMap.values());

    const cvMap = new Map<string, any>();
    for (const defCv of DEFAULT_STANDARD_CULTIVARS) {
      cvMap.set(defCv.cultivar_id, { ...defCv });
    }
    if (Array.isArray(ov.cultivars)) {
      for (const curCv of ov.cultivars) {
        if (!curCv?.cultivar_id) continue;
        const base = cvMap.get(curCv.cultivar_id) || {};
        cvMap.set(curCv.cultivar_id, { ...base, ...curCv });
      }
    }
    ov.cultivars = Array.from(cvMap.values());
  };

  const loadStoredCultivationStageCodes = (): any[] => {
    try {
      const raw = localStorage.getItem(CULT_STAGE_CODES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return [...DEFAULT_CULTIVATION_STAGE_BASIC_CODES];
  };

  const saveStoredCultivationStageCodes = (list: any[]) => {
    try {
      const sorted = [...list].sort(
        (a: any, b: any) =>
          String(a.crop_id || '').localeCompare(String(b.crop_id || '')) ||
          Number(a.stage_order || 1) - Number(b.stage_order || 1) ||
          String(a.stage_code || '').localeCompare(String(b.stage_code || ''))
      );
      localStorage.setItem(CULT_STAGE_CODES_STORAGE_KEY, JSON.stringify(sorted));
      return sorted;
    } catch {
      return list;
    }
  };

  const getDeletedCatCodeSet = (): Set<string> => {
    try {
      const raw = localStorage.getItem(DELETED_CAT_CODES_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  };

  const markCatCodeDeleted = (table: string, code?: string, name?: string) => {
    try {
      const s = getDeletedCatCodeSet();
      const cleanCode = String(code || '').trim();
      const cleanName = String(name || '').trim();
      if (cleanCode) s.add(`${table}:${cleanCode}`);
      if (cleanName) s.add(`${table}:name:${cleanName}`);
      localStorage.setItem(DELETED_CAT_CODES_KEY, JSON.stringify([...s]));
    } catch {
      // ignore
    }
  };

  const unmarkCatCodeDeleted = (table: string, code?: string, name?: string) => {
    try {
      const s = getDeletedCatCodeSet();
      const cleanCode = String(code || '').trim();
      const cleanName = String(name || '').trim();
      let changed = false;
      if (cleanCode && s.delete(`${table}:${cleanCode}`)) changed = true;
      if (cleanName && s.delete(`${table}:name:${cleanName}`)) changed = true;
      if (changed) {
        localStorage.setItem(DELETED_CAT_CODES_KEY, JSON.stringify([...s]));
      }
    } catch {
      // ignore
    }
  };

  const filterOutDeletedCodes = (table: string, list: any[]): any[] => {
    if (!Array.isArray(list)) return [];
    const deletedSet = getDeletedCatCodeSet();
    return list.filter((c: any) => {
      const code = String(c?.category_code || c?.code || '').trim();
      const name = String(c?.category_name || c?.sub_type_name || c?.name || '').trim();
      if (!code && !name) return false;
      if (code && deletedSet.has(`${table}:${code}`)) return false;
      if (name && deletedSet.has(`${table}:name:${name}`)) return false;
      return true;
    });
  };

  try {
    if (!localStorage.getItem(CAT_PURGE_MIGRATION_KEY)) {
      markCatCodeDeleted('seed_category_code', 'CAT-SEED-06', 'test');
      markCatCodeDeleted('seedling_category_code', 'CAT-SDL-06', 'TEST');
      const savedRaw = localStorage.getItem(OVERVIEW_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (Array.isArray(parsed?.seedCategoryCodes)) {
          parsed.seedCategoryCodes = filterOutDeletedCodes('seed_category_code', parsed.seedCategoryCodes);
        }
        if (Array.isArray(parsed?.seedlingCategoryCodes)) {
          parsed.seedlingCategoryCodes = filterOutDeletedCodes('seedling_category_code', parsed.seedlingCategoryCodes);
        }
        localStorage.setItem(OVERVIEW_STORAGE_KEY, JSON.stringify(parsed));
      }
      localStorage.setItem(CAT_PURGE_MIGRATION_KEY, '1');
    }

    const DANWOL_ONLY_MIGRATION_KEY = 'hanfarm_member_danwol_only_v1';
    if (!localStorage.getItem(DANWOL_ONLY_MIGRATION_KEY)) {
      localStorage.removeItem(MYPAGE_STORAGE_KEY);
      localStorage.removeItem(MEMBERS_STORAGE_KEY);
      localStorage.removeItem('hanfarm_deleted_schedule_keys_v1');
      const savedOvRaw = localStorage.getItem(OVERVIEW_STORAGE_KEY);
      if (savedOvRaw) {
        const parsedOv = JSON.parse(savedOvRaw);
        if (Array.isArray(parsedOv?.scheduleRequests)) {
          parsedOv.scheduleRequests = parsedOv.scheduleRequests.filter(
            (r: any) => r?.request_no === 'REQ-20261106-009' || r?.eupmyeondong === '단월동'
          );
        }
        if (Array.isArray(parsedOv?.cultivationRecords)) {
          parsedOv.cultivationRecords = parsedOv.cultivationRecords.filter(
            (r: any) => r?.record_id === 'CULT-2026-000123' || r?.eupmyeondong === '단월동'
          );
        }
        localStorage.setItem(OVERVIEW_STORAGE_KEY, JSON.stringify(parsedOv));
      }
      localStorage.setItem(DANWOL_ONLY_MIGRATION_KEY, '1');
    }

    const CLEAR_SCHEDULE_CONFIRM_MIGRATION_KEY = 'hanfarm_clear_schedule_confirm_data_v1';
    if (!localStorage.getItem(CLEAR_SCHEDULE_CONFIRM_MIGRATION_KEY)) {
      localStorage.removeItem(MYPAGE_STORAGE_KEY);
      localStorage.removeItem('hanfarm_stage_item_completions_v2');
      localStorage.removeItem('hanfarm_custom_schedule_items_v1');
      localStorage.removeItem('hanfarm_schedule_stage_recommendations_db_v1');
      localStorage.setItem(
        'hanfarm_deleted_schedule_keys_v1',
        JSON.stringify(['REQ-20261106-009', 'CPLAN-CB-01', 'CULT-2026-000123'])
      );
      const savedOvRaw = localStorage.getItem(OVERVIEW_STORAGE_KEY);
      if (savedOvRaw) {
        const parsedOv = JSON.parse(savedOvRaw);
        parsedOv.scheduleRequests = [];
        parsedOv.cultivationRecords = [];
        localStorage.setItem(OVERVIEW_STORAGE_KEY, JSON.stringify(parsedOv));
      }
      localStorage.setItem(CLEAR_SCHEDULE_CONFIRM_MIGRATION_KEY, '1');
    }

    const CLEAR_AGRO_PURCHASE_MIGRATION_KEY = 'hanfarm_clear_agro_purchase_history_v1';
    if (!localStorage.getItem(CLEAR_AGRO_PURCHASE_MIGRATION_KEY)) {
      localStorage.setItem('hanfarm_stage_purchase_history_v1', '[]');
      const savedMpRaw = localStorage.getItem(MYPAGE_STORAGE_KEY);
      if (savedMpRaw) {
        const parsedMp = JSON.parse(savedMpRaw);
        parsedMp.orders = [];
        localStorage.setItem(MYPAGE_STORAGE_KEY, JSON.stringify(parsedMp));
      }
      localStorage.setItem(CLEAR_AGRO_PURCHASE_MIGRATION_KEY, '1');
    }
  } catch {
    // ignore migration errors
  }

  const resolveFertilizerMainType = (
    subTypeOrCode?: string | null,
    explicitMainType?: string | null
  ): '천연비료' | '화학비료' => {
    const m = String(explicitMainType || '').trim();
    if (m === '천연비료' || m === '화학비료') return m;
    const s = String(subTypeOrCode || '').trim();
    if (
      s.includes('유기질') ||
      s.includes('퇴비') ||
      s.includes('토양개량') ||
      s.includes('칼슘') ||
      s.includes('규산') ||
      s === 'CAT-ORG-COMP' ||
      s === 'CAT-SOIL-CALC'
    ) {
      return '천연비료';
    }
    return '화학비료';
  };

  const getSnapshot = () => {
    if (!snapshotPromise) {
      const base = getBasePath();
      snapshotPromise = origFetch(`${base}/static-api/snapshot.json`)
        .then((r) => r.json())
        .then((data) => {
          cachedImageMap = data?.imageMap || {};
          try {
            const savedOv = localStorage.getItem(OVERVIEW_STORAGE_KEY);
            if (savedOv && data?.overview) {
              const parsedOv = JSON.parse(savedOv);
              const defaultSeedCodes = data.overview.seedCategoryCodes;
              const defaultSeedlingCodes = data.overview.seedlingCategoryCodes;
              data.overview = { ...data.overview, ...parsedOv };
              if (!Array.isArray(data.overview.seedCategoryCodes) || data.overview.seedCategoryCodes.length === 0) {
                data.overview.seedCategoryCodes = defaultSeedCodes || [];
              }
              if (!Array.isArray(data.overview.seedlingCategoryCodes) || data.overview.seedlingCategoryCodes.length === 0) {
                data.overview.seedlingCategoryCodes = defaultSeedlingCodes || [];
              }
              data.overview.seedCategoryCodes = filterOutDeletedCodes('seed_category_code', data.overview.seedCategoryCodes);
              data.overview.seedlingCategoryCodes = filterOutDeletedCodes('seedling_category_code', data.overview.seedlingCategoryCodes);
              data.overview.fertilizerCategoryCodes = filterOutDeletedCodes('fertilizer_category_code', data.overview.fertilizerCategoryCodes || []);
              data.overview.nutrientCategoryCodes = filterOutDeletedCodes('nutrient_category_code', data.overview.nutrientCategoryCodes || []);
              data.overview.pesticideCategoryCodes = filterOutDeletedCodes('pesticide_category_code', data.overview.pesticideCategoryCodes || []);
            }
          } catch {
            // ignore
          }
          try {
            const savedMp = localStorage.getItem(MYPAGE_STORAGE_KEY);
            if (savedMp && data?.mypage) {
              const parsedMp = JSON.parse(savedMp);
              data.mypage = { ...data.mypage, ...parsedMp };
            }
          } catch {
            // ignore
          }
          if (data?.overview && Array.isArray(data.overview.fertilizerCategoryCodes)) {
            const defaultOrder: Record<string, number> = {
              'CAT-ORG-COMP': 1,
              'CAT-SOIL-CALC': 2,
              'CAT-NPK-COMP': 3,
              'CAT-NK-TOP': 4,
              'CAT-CRF-SLOW': 5,
              'CAT-SINGLE-K': 6,
            };
            data.overview.fertilizerCategoryCodes = data.overview.fertilizerCategoryCodes
              .map((c: any) => {
                const key = c.category_code || c.code;
                const label = c.sub_type_name || c.category_name || c.name || key;
                return {
                  ...c,
                  main_type: resolveFertilizerMainType(label, c.main_type),
                  sort_order: defaultOrder[key] ?? Number(c.sort_order || 99),
                };
              })
              .sort((a: any, b: any) => Number(a.sort_order || 99) - Number(b.sort_order || 99));
          }
          if (data?.fertilizer) {
            if (Array.isArray(data.fertilizer.fertilizerCategories)) {
              const defaultOrder: Record<string, number> = {
                'CAT-ORG-COMP': 1,
                'CAT-SOIL-CALC': 2,
                'CAT-NPK-COMP': 3,
                'CAT-NK-TOP': 4,
                'CAT-CRF-SLOW': 5,
                'CAT-SINGLE-K': 6,
              };
              data.fertilizer.fertilizerCategories = data.fertilizer.fertilizerCategories
                .map((c: any) => {
                  const key = c.category_code || c.code;
                  const label = c.sub_type_name || c.category_name || c.name || key;
                  return {
                    ...c,
                    main_type: resolveFertilizerMainType(label, undefined),
                    sort_order: defaultOrder[key] ?? Number(c.sort_order || 99),
                  };
                })
                .sort((a: any, b: any) => Number(a.sort_order || 99) - Number(b.sort_order || 99));
            }
            if (Array.isArray(data.fertilizer.allItems)) {
              data.fertilizer.allItems = data.fertilizer.allItems.map((it: any) => ({
                ...it,
                main_type: resolveFertilizerMainType(it.sub_type || it.sub_type_name || it.sub_type_code, it.main_type),
              }));
            }
            if (Array.isArray(data.fertilizer.items)) {
              data.fertilizer.items = data.fertilizer.items.map((it: any) => ({
                ...it,
                main_type: resolveFertilizerMainType(it.sub_type || it.sub_type_name || it.sub_type_code, it.main_type),
              }));
            }
          }
          rewriteStaticAssets();
          return data;
        })
        .catch(() => ({}));
    }
    return snapshotPromise;
  };

  const persistOverview = (ov: any) => {
    try {
      localStorage.setItem(OVERVIEW_STORAGE_KEY, JSON.stringify(ov));
    } catch {
      // ignore
    }
  };

  const deduplicateCropPlanList = (plans: any[]): any[] => {
    if (!Array.isArray(plans)) return [];
    const seenReqNos = new Set<string>();
    const seenPlanIds = new Set<string>();
    const result: any[] = [];
    for (const cp of plans) {
      if (!cp) continue;
      const rNo = String(cp.request_no || '').trim();
      const pId = String(cp.crop_plan_id || '').trim();
      if (rNo && seenReqNos.has(rNo)) continue;
      if (pId && seenPlanIds.has(pId)) continue;
      if (rNo) seenReqNos.add(rNo);
      if (pId) seenPlanIds.add(pId);
      result.push(cp);
    }
    return result;
  };

  const persistMyPage = (mp: any) => {
    try {
      if (mp && Array.isArray(mp.cropPlans)) {
        mp.cropPlans = deduplicateCropPlanList(mp.cropPlans);
      }
      localStorage.setItem(MYPAGE_STORAGE_KEY, JSON.stringify(mp));
    } catch {
      // ignore
    }
  };

  const jsonResponse = (obj: unknown, status = 200) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });

  const parseBody = (init?: RequestInit): any => {
    if (!init?.body) return {};
    try {
      return JSON.parse(String(init.body));
    } catch {
      return {};
    }
  };

  const handleStaticApi = async (rawUrl: string, init?: RequestInit): Promise<Response> => {
    const snap = await getSnapshot();
    const u = new URL(rawUrl, window.location.origin);
    const p = u.pathname;
    const method = (init?.method || 'GET').toUpperCase();

    const SB_URL = 'https://eaycjzvtlstijkucmbau.supabase.co';
    const SB_KEY =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVheWNqenZ0bHN0aWprdWNtYmF1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzkxMjcwNSwiZXhwIjoyMTA5NDg4NzA1fQ.2MkDiCld3tG2rTNi3XVtIkRh9I96r06H5w_mo1IEwP4';
    const getKstNowStr = () =>
      new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');

    const sbSelect = async (table: string, query = 'select=*'): Promise<any[] | null> => {
      try {
        const r = await origFetch(`${SB_URL}/rest/v1/${table}?${query}`, {
          method: 'GET',
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
            Accept: 'application/json',
          },
          cache: 'no-store',
        });
        if (!r.ok) return null;
        const data = await r.json();
        return Array.isArray(data) ? data : null;
      } catch {
        return null;
      }
    };

    const sbUpsert = async (
      table: string,
      payload: Record<string, any> | Record<string, any>[],
      onConflict: string
    ): Promise<boolean> => {
      try {
        const r = await origFetch(
          `${SB_URL}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
          {
            method: 'POST',
            headers: {
              apikey: SB_KEY,
              Authorization: `Bearer ${SB_KEY}`,
              'Content-Type': 'application/json',
              Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify(payload),
          }
        );
        return Boolean(r && r.ok);
      } catch {
        return false;
      }
    };

    const sbDelete = async (table: string, filterQuery: string): Promise<boolean> => {
      try {
        const r = await origFetch(`${SB_URL}/rest/v1/${table}?${filterQuery}`, {
          method: 'DELETE',
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
          },
        });
        return Boolean(r && r.ok);
      } catch {
        return false;
      }
    };

    const normalizeCategoryCodeList = (
      rawList: any[],
      productItems: any[] = [],
      isFertilizer = false
    ) => {
      const items = Array.isArray(productItems) ? productItems : [];
      return (Array.isArray(rawList) ? rawList : [])
        .map((c: any, idx: number) => {
          const code = String(c.category_code || c.code || '').trim();
          const name = String(c.category_name || c.sub_type_name || c.name || code).trim();
          const desc = String(c.description ?? c.desc ?? '').trim();
          const sortOrder = Number(c.sort_order) || idx + 1;
          const matchedCount = items.filter(
            (it: any) =>
              (code && it.category_code === code) ||
              (name && (it.sub_type === name || it.sub_type_name === name))
          ).length;
          const productCount = items.length > 0 ? matchedCount : Number(c.product_count) || 0;
          const mainType = isFertilizer
            ? resolveFertilizerMainType(name || code, c.main_type)
            : c.main_type;
          return {
            ...c,
            category_code: code,
            category_name: name,
            description: desc,
            sort_order: sortOrder,
            product_count: productCount,
            code,
            name,
            desc,
            ...(mainType ? { main_type: mainType } : {}),
          };
        })
        .sort((a: any, b: any) => Number(a.sort_order || 99) - Number(b.sort_order || 99));
    };

    const bindAgroItemsToCategoryCodes = (items: any[], catCodeList: any[]) => {
      if (!Array.isArray(items)) return [];
      const byCode = new Map<string, string>();
      for (const c of Array.isArray(catCodeList) ? catCodeList : []) {
        const code = String(c.category_code || c.code || '').trim();
        const name = String(c.category_name || c.name || '').trim();
        if (code && name) byCode.set(code, name);
      }
      return items.map((it: any) => {
        const code = String(it?.category_code || '').trim();
        const boundName = code ? byCode.get(code) : undefined;
        if (boundName && (it.sub_type !== boundName || it.sub_type_name !== boundName)) {
          return { ...it, sub_type: boundName, sub_type_name: boundName };
        }
        return it;
      });
    };

    const mergeCategoryCodeSources = async (
      table: string,
      localList: any[],
      remoteList: any[] | null
    ): Promise<any[]> => {
      const deletedSet = getDeletedCatCodeSet();
      const safeLocal = filterOutDeletedCodes(table, localList);
      if (Array.isArray(remoteList)) {
        for (const r of remoteList) {
          const code = String(r?.category_code || r?.code || '').trim();
          const name = String(r?.category_name || r?.sub_type_name || r?.name || '').trim();
          if ((code && deletedSet.has(`${table}:${code}`)) || (name && deletedSet.has(`${table}:name:${name}`))) {
            if (code) {
              sbDelete(table, `category_code=eq.${encodeURIComponent(code)}`).catch(() => {});
            }
          }
        }
        const safeRemote = filterOutDeletedCodes(table, remoteList);
        if (safeRemote.length > 0) {
          return [...safeRemote].sort(
            (a: any, b: any) => Number(a.sort_order || 99) - Number(b.sort_order || 99)
          );
        }
      }
      return safeLocal;
    };

    const syncOverviewAndAgroCategories = async (pullFromSupabase = false) => {
      const ov = (snap.overview = snap.overview || {});
      try {
        const savedOvRaw = localStorage.getItem(OVERVIEW_STORAGE_KEY);
        if (savedOvRaw) {
          const parsedSavedOv = JSON.parse(savedOvRaw);
          if (Array.isArray(parsedSavedOv?.seedCategoryCodes)) {
            ov.seedCategoryCodes = filterOutDeletedCodes('seed_category_code', parsedSavedOv.seedCategoryCodes);
          }
          if (Array.isArray(parsedSavedOv?.seedlingCategoryCodes)) {
            ov.seedlingCategoryCodes = filterOutDeletedCodes('seedling_category_code', parsedSavedOv.seedlingCategoryCodes);
          }
          if (Array.isArray(parsedSavedOv?.fertilizerCategoryCodes)) {
            ov.fertilizerCategoryCodes = filterOutDeletedCodes('fertilizer_category_code', parsedSavedOv.fertilizerCategoryCodes);
          }
          if (Array.isArray(parsedSavedOv?.nutrientCategoryCodes)) {
            ov.nutrientCategoryCodes = filterOutDeletedCodes('nutrient_category_code', parsedSavedOv.nutrientCategoryCodes);
          }
          if (Array.isArray(parsedSavedOv?.pesticideCategoryCodes)) {
            ov.pesticideCategoryCodes = filterOutDeletedCodes('pesticide_category_code', parsedSavedOv.pesticideCategoryCodes);
          }
        }
      } catch {
        // ignore localStorage read errors
      }
      ov.seedCategoryCodes = filterOutDeletedCodes('seed_category_code', ov.seedCategoryCodes || snap.seed?.seedCategories || []);
      ov.seedlingCategoryCodes = filterOutDeletedCodes('seedling_category_code', ov.seedlingCategoryCodes || snap.seedling?.seedlingCategories || []);
      ov.fertilizerCategoryCodes = filterOutDeletedCodes('fertilizer_category_code', ov.fertilizerCategoryCodes || snap.fertilizer?.fertilizerCategories || []);
      ov.nutrientCategoryCodes = filterOutDeletedCodes('nutrient_category_code', ov.nutrientCategoryCodes || snap.nutrient?.nutrientCategories || []);
      ov.pesticideCategoryCodes = filterOutDeletedCodes('pesticide_category_code', ov.pesticideCategoryCodes || snap.pesticide?.pesticideCategories || []);
      ov.cultivationStageCodes = loadStoredCultivationStageCodes();
      ensureCompleteCropsAndCultivars(ov);

      if (pullFromSupabase) {
        try {
          const [
            sbGroups,
            sbSeedCats,
            sbSeedlingCats,
            sbFertCats,
            sbNutrCats,
            sbPestCats,
            sbCultStageCodes,
            sbCrops,
            sbCultivars,
            sbSystems,
            sbGrowthTypes,
            sbGrowthCodes,
          ] = await Promise.all([
            sbSelect('crop_group', 'select=*&order=sort_order.asc'),
            sbSelect('seed_category_code', 'select=*&order=sort_order.asc'),
            sbSelect('seedling_category_code', 'select=*&order=sort_order.asc'),
            sbSelect('fertilizer_category_code', 'select=*&order=sort_order.asc'),
            sbSelect('nutrient_category_code', 'select=*&order=sort_order.asc'),
            sbSelect('pesticide_category_code', 'select=*&order=sort_order.asc'),
            sbSelect('cultivation_stage_basic_code', 'select=*&order=crop_id.asc,stage_order.asc'),
            sbSelect('crop', 'select=*'),
            sbSelect('cultivar', 'select=*'),
            sbSelect('cropping_system', 'select=*'),
            sbSelect('growth_type_code', 'select=*&order=sort_order.asc'),
            sbSelect('growth_process_code', 'select=*&order=sort_order.asc'),
          ]);
          if (Array.isArray(sbGroups) && sbGroups.length > 0) {
            const gMap = new Map<string, any>();
            for (const g of ov.groups || []) {
              if (g?.group_id) gMap.set(g.group_id, g);
            }
            const sbGroupIds = new Set<string>();
            for (const rg of sbGroups) {
              if (rg?.group_id) {
                sbGroupIds.add(rg.group_id);
                gMap.set(rg.group_id, { ...(gMap.get(rg.group_id) || {}), ...rg });
              }
            }
            for (const lg of ov.groups || []) {
              if (lg?.group_id && !sbGroupIds.has(lg.group_id)) {
                sbUpsert(
                  'crop_group',
                  {
                    group_id: lg.group_id,
                    group_name: lg.group_name || lg.group_id,
                    description: lg.description || '',
                    icon_name: lg.icon_name || 'Sprout',
                    sort_order: Number(lg.sort_order) || 1,
                    is_active: 1,
                  },
                  'group_id'
                ).catch(() => {});
              }
            }
            ov.groups = Array.from(gMap.values()).sort(
              (a: any, b: any) => Number(a.sort_order || 99) - Number(b.sort_order || 99)
            );
          }
          if (Array.isArray(sbCrops) && sbCrops.length > 0) {
            const cMap = new Map<string, any>();
            for (const c of ov.crops || []) cMap.set(c.crop_id, c);
            const sbCropIds = new Set<string>();
            for (const rc of sbCrops) {
              if (rc?.crop_id) {
                sbCropIds.add(rc.crop_id);
                cMap.set(rc.crop_id, { ...(cMap.get(rc.crop_id) || {}), ...rc });
              }
            }
            for (const lc of ov.crops || []) {
              if (lc?.crop_id && !sbCropIds.has(lc.crop_id)) {
                sbUpsert(
                  'crop',
                  {
                    crop_id: lc.crop_id,
                    group_id: lc.group_id || 'GRP-LEAF',
                    crop_name: lc.crop_name || lc.crop_id,
                    scientific_name: lc.scientific_name || '',
                    description: lc.description || '',
                    min_temp: Number(lc.min_temp ?? 5),
                    max_temp: Number(lc.max_temp ?? 25),
                    opt_temp: String(lc.opt_temp || '15~20'),
                    planting_type: lc.planting_type === '모종' ? '모종' : '씨',
                    germination_temp: lc.planting_type === '모종' ? '' : String(lc.germination_temp || ''),
                    is_active: 1,
                  },
                  'crop_id'
                ).catch(() => {});
              }
            }
            ov.crops = Array.from(cMap.values());
          }
          if (Array.isArray(sbCultivars) && sbCultivars.length > 0) {
            const cvMap = new Map<string, any>();
            for (const cv of ov.cultivars || []) cvMap.set(cv.cultivar_id, cv);
            const sbCvIds = new Set<string>();
            for (const rcv of sbCultivars) {
              if (rcv?.cultivar_id) {
                sbCvIds.add(rcv.cultivar_id);
                cvMap.set(rcv.cultivar_id, { ...(cvMap.get(rcv.cultivar_id) || {}), ...rcv });
              }
            }
            // 로컬 캐시(localStorage)에만 등록되어 있던 신규 품종이 있으면 즉시 Supabase 클라우드 DB에 자동 업로드하여 원격 사용자에게도 보이도록 처리
            for (const lcv of ov.cultivars || []) {
              if (lcv?.cultivar_id && !sbCvIds.has(lcv.cultivar_id)) {
                sbUpsert(
                  'cultivar',
                  {
                    cultivar_id: lcv.cultivar_id,
                    crop_id: lcv.crop_id || 'CRP-CABBAGE',
                    cultivar_name: lcv.cultivar_name || lcv.cultivar_id,
                    maturity_type: lcv.maturity_type || '중생종',
                    avg_growth_days: Number(lcv.avg_growth_days) || 85,
                    characteristics: lcv.characteristics || '',
                    min_temp: Number(lcv.min_temp ?? 5),
                    max_temp: Number(lcv.max_temp ?? 25),
                    opt_temp: String(lcv.opt_temp || '15~20'),
                    planting_type: lcv.planting_type === '모종' ? '모종' : '씨',
                    germination_temp: lcv.planting_type === '모종' ? '' : String(lcv.germination_temp || ''),
                    is_active: 1,
                  },
                  'cultivar_id'
                ).catch(() => {});
              }
            }
            ov.cultivars = Array.from(cvMap.values());
          }
          if (Array.isArray(sbSystems) && sbSystems.length > 0) {
            const sMap = new Map<string, any>();
            for (const s of ov.systems || []) {
              if (s?.system_id) sMap.set(s.system_id, s);
            }
            for (const rs of sbSystems) {
              if (rs?.system_id) sMap.set(rs.system_id, { ...(sMap.get(rs.system_id) || {}), ...rs });
            }
            ov.systems = Array.from(sMap.values());
          }
          if (Array.isArray(sbGrowthTypes) && sbGrowthTypes.length > 0) {
            ov.growthTypeCodes = sbGrowthTypes;
          }
          if (Array.isArray(sbGrowthCodes) && sbGrowthCodes.length > 0) {
            ov.growthProcessCodes = sbGrowthCodes;
          }
          ensureCompleteCropsAndCultivars(ov);
          if (Array.isArray(sbCultStageCodes) && sbCultStageCodes.length > 0) {
            const mergedByCode = new Map<string, any>();
            for (const d of DEFAULT_CULTIVATION_STAGE_BASIC_CODES) {
              mergedByCode.set(String(d.stage_code), d);
            }
            for (const r of sbCultStageCodes) {
              if (r?.stage_code) mergedByCode.set(String(r.stage_code), r);
            }
            ov.cultivationStageCodes = saveStoredCultivationStageCodes(Array.from(mergedByCode.values()));
          }
          ov.seedCategoryCodes = await mergeCategoryCodeSources(
            'seed_category_code',
            ov.seedCategoryCodes || snap.seed?.seedCategories || [],
            sbSeedCats
          );
          ov.seedlingCategoryCodes = await mergeCategoryCodeSources(
            'seedling_category_code',
            ov.seedlingCategoryCodes || snap.seedling?.seedlingCategories || [],
            sbSeedlingCats
          );
          ov.fertilizerCategoryCodes = await mergeCategoryCodeSources(
            'fertilizer_category_code',
            ov.fertilizerCategoryCodes || snap.fertilizer?.fertilizerCategories || [],
            sbFertCats
          );
          ov.nutrientCategoryCodes = await mergeCategoryCodeSources(
            'nutrient_category_code',
            ov.nutrientCategoryCodes || snap.nutrient?.nutrientCategories || [],
            sbNutrCats
          );
          ov.pesticideCategoryCodes = await mergeCategoryCodeSources(
            'pesticide_category_code',
            ov.pesticideCategoryCodes || snap.pesticide?.pesticideCategories || [],
            sbPestCats
          );
        } catch {
          // ignore network errors
        }
      }

      if (snap.seed) {
        const rawSeedItems = Array.isArray(snap.seed.allItems)
          ? snap.seed.allItems
          : Array.isArray(snap.seed.items)
          ? snap.seed.items
          : [];
        const normSeedCats = normalizeCategoryCodeList(
          ov.seedCategoryCodes || snap.seed.seedCategories || [],
          rawSeedItems
        );
        const boundSeedItems = bindAgroItemsToCategoryCodes(rawSeedItems, normSeedCats);
        snap.seed.allItems = boundSeedItems;
        snap.seed.items = boundSeedItems;
        ov.seedCategoryCodes = normalizeCategoryCodeList(normSeedCats, boundSeedItems);
        snap.seed.seedCategories = ov.seedCategoryCodes;
        snap.seed.fertilizerCategories = ov.seedCategoryCodes;
        snap.seed.subTypes = ov.seedCategoryCodes.map((c: any) => c.category_name);
      }

      if (snap.seedling) {
        const rawSeedlingItems = Array.isArray(snap.seedling.allItems)
          ? snap.seedling.allItems
          : Array.isArray(snap.seedling.items)
          ? snap.seedling.items
          : [];
        const normSeedlingCats = normalizeCategoryCodeList(
          ov.seedlingCategoryCodes || snap.seedling.seedlingCategories || [],
          rawSeedlingItems
        );
        const boundSeedlingItems = bindAgroItemsToCategoryCodes(rawSeedlingItems, normSeedlingCats);
        snap.seedling.allItems = boundSeedlingItems;
        snap.seedling.items = boundSeedlingItems;
        ov.seedlingCategoryCodes = normalizeCategoryCodeList(normSeedlingCats, boundSeedlingItems);
        snap.seedling.seedlingCategories = ov.seedlingCategoryCodes;
        snap.seedling.fertilizerCategories = ov.seedlingCategoryCodes;
        snap.seedling.subTypes = ov.seedlingCategoryCodes.map((c: any) => c.category_name);
      }

      if (snap.fertilizer) {
        const rawFertItems = Array.isArray(snap.fertilizer.allItems)
          ? snap.fertilizer.allItems
          : Array.isArray(snap.fertilizer.items)
          ? snap.fertilizer.items
          : [];
        const normFertCats = normalizeCategoryCodeList(
          ov.fertilizerCategoryCodes || snap.fertilizer.fertilizerCategories || [],
          rawFertItems,
          true
        );
        const boundFertItems = bindAgroItemsToCategoryCodes(rawFertItems, normFertCats);
        snap.fertilizer.allItems = boundFertItems;
        snap.fertilizer.items = boundFertItems;
        ov.fertilizerCategoryCodes = normalizeCategoryCodeList(normFertCats, boundFertItems, true);
        snap.fertilizer.fertilizerCategories = ov.fertilizerCategoryCodes;
        snap.fertilizer.subTypes = ov.fertilizerCategoryCodes.map((c: any) => c.category_name);
      }

      if (snap.nutrient) {
        const rawNutrItems = Array.isArray(snap.nutrient.allItems)
          ? snap.nutrient.allItems
          : Array.isArray(snap.nutrient.items)
          ? snap.nutrient.items
          : [];
        const normNutrCats = normalizeCategoryCodeList(
          ov.nutrientCategoryCodes || snap.nutrient.nutrientCategories || [],
          rawNutrItems
        );
        const boundNutrItems = bindAgroItemsToCategoryCodes(rawNutrItems, normNutrCats);
        snap.nutrient.allItems = boundNutrItems;
        snap.nutrient.items = boundNutrItems;
        ov.nutrientCategoryCodes = normalizeCategoryCodeList(normNutrCats, boundNutrItems);
        snap.nutrient.nutrientCategories = ov.nutrientCategoryCodes;
        snap.nutrient.subTypes = ov.nutrientCategoryCodes.map((c: any) => c.category_name);
      }

      if (snap.pesticide) {
        const rawPestItems = Array.isArray(snap.pesticide.allItems)
          ? snap.pesticide.allItems
          : Array.isArray(snap.pesticide.items)
          ? snap.pesticide.items
          : [];
        const normPestCats = normalizeCategoryCodeList(
          ov.pesticideCategoryCodes || snap.pesticide.pesticideCategories || [],
          rawPestItems
        );
        const boundPestItems = bindAgroItemsToCategoryCodes(rawPestItems, normPestCats);
        snap.pesticide.allItems = boundPestItems;
        snap.pesticide.items = boundPestItems;
        ov.pesticideCategoryCodes = normalizeCategoryCodeList(normPestCats, boundPestItems);
        snap.pesticide.pesticideCategories = ov.pesticideCategoryCodes;
        snap.pesticide.subTypes = ov.pesticideCategoryCodes.map((c: any) => c.category_name);
      }

      persistOverview(ov);
      return ov;
    };

    // 1. 농자재 상품 조회·저장·삭제
    if (p === '/api/agro-materials') {
      await syncOverviewAndAgroCategories(true);
      const ov = snap.overview || {};
      const cat = (u.searchParams.get('category') || 'FERTILIZER').toUpperCase();
      const mainType = (u.searchParams.get('main_type') || u.searchParams.get('mainType') || '').trim();
      const subType = (u.searchParams.get('subType') || u.searchParams.get('sub_type') || '').trim();
      const isOrganicParam = u.searchParams.get('is_organic') ?? u.searchParams.get('organicOnly') ?? 'ALL';
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, Number(u.searchParams.get('page')) || 1);
      const pageSize = Math.max(1, Number(u.searchParams.get('pageSize')) || 20);

      const src =
        cat === 'NUTRIENT'
          ? snap.nutrient
          : cat === 'PESTICIDE'
          ? snap.pesticide
          : cat === 'SEED'
          ? snap.seed
          : cat === 'SEEDLING'
          ? snap.seedling
          : snap.fertilizer;

      const activeCategoryCodeList: any[] =
        cat === 'NUTRIENT'
          ? ov.nutrientCategoryCodes || []
          : cat === 'PESTICIDE'
          ? ov.pesticideCategoryCodes || []
          : cat === 'SEED'
          ? ov.seedCategoryCodes || []
          : cat === 'SEEDLING'
          ? ov.seedlingCategoryCodes || []
          : ov.fertilizerCategoryCodes || [];

      const matchedCatObj =
        subType && subType !== 'ALL'
          ? activeCategoryCodeList.find(
              (c: any) =>
                c.category_name === subType || c.name === subType || c.category_code === subType || c.code === subType
            )
          : null;

      const allItems: any[] = Array.isArray(src?.allItems) ? src.allItems : Array.isArray(src?.items) ? src.items : [];
      const filtered = allItems.filter((it) => {
        if (cat === 'FERTILIZER' && mainType && mainType !== 'ALL') {
          const itemMain = resolveFertilizerMainType(it.sub_type || it.sub_type_name || it.sub_type_code, it.main_type);
          if (itemMain !== mainType) return false;
        }
        if (subType && subType !== 'ALL') {
          const matchesSubName = it.sub_type === subType || it.sub_type_name === subType || it.category_code === subType;
          const matchesCatCode = matchedCatObj && it.category_code && it.category_code === matchedCatObj.category_code;
          if (!matchesSubName && !matchesCatCode) return false;
        }
        if (isOrganicParam === '1' || isOrganicParam === 'true') {
          if (Number(it.is_organic) !== 1) return false;
        } else if (isOrganicParam === '0' || isOrganicParam === 'false') {
          if (Number(it.is_organic) !== 0) return false;
        }
        if (q) {
          const hay = `${it.product_name || ''} ${it.manufacturer || ''} ${it.material_id || ''} ${it.main_type || ''} ${it.sub_type || ''} ${it.sub_type_name || ''} ${it.target_crops || ''} ${it.target_nutrient_or_pest || ''} ${it.key_effect || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const pagedItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

      return jsonResponse({
        ...(src || {}),
        items: filtered,
        allItems: filtered,
        pagedItems,
        total,
        page: safePage,
        pageSize,
        totalPages,
        subTypes: activeCategoryCodeList.map((c: any) => c.category_name || c.name),
        fertilizerCategories: ov.fertilizerCategoryCodes,
        nutrientCategories: ov.nutrientCategoryCodes,
        pesticideCategories: ov.pesticideCategoryCodes,
        seedCategories: ov.seedCategoryCodes,
        seedlingCategories: ov.seedlingCategoryCodes,
      });
    }

    if (p === '/api/agro-materials/save' && method === 'POST') {
      const body = parseBody(init);
      const cat = String(body.material_category || 'FERTILIZER').toUpperCase();
      if (cat === 'FERTILIZER') {
        body.main_type = resolveFertilizerMainType(body.sub_type || body.sub_type_code, body.main_type);
      }
      const src =
        cat === 'NUTRIENT'
          ? snap.nutrient
          : cat === 'PESTICIDE'
          ? snap.pesticide
          : cat === 'SEED'
          ? snap.seed
          : cat === 'SEEDLING'
          ? snap.seedling
          : snap.fertilizer;
      if (src) {
        const list: any[] = Array.isArray(src.allItems) ? src.allItems : Array.isArray(src.items) ? src.items : [];
        const idx = list.findIndex((x) => x.material_id === body.material_id);
        if (idx >= 0) list[idx] = { ...list[idx], ...body };
        else list.unshift(body);
        src.allItems = list;
        src.items = list;
      }
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/agro-materials/delete' && method === 'POST') {
      const { material_id } = parseBody(init);
      for (const src of [snap.fertilizer, snap.nutrient, snap.pesticide, snap.seed, snap.seedling]) {
        if (src && Array.isArray(src.allItems)) {
          src.allItems = src.allItems.filter((x: any) => x.material_id !== material_id);
          src.items = src.allItems;
        }
      }
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    // 2. 기초코드 및 전체 Overview API
    if (p === '/api/overview') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse(ov || {});
    }

    if (p === '/api/taxonomy/group' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.groups) ? [...ov.groups] : [];
      const idx = list.findIndex((g) => g.group_id === body.group_id);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        group_id: String(body.group_id || '').trim(),
        group_name: String(body.group_name || '').trim(),
        description: String(body.description || '').trim(),
        icon_name: String(body.icon_name || (idx >= 0 ? list[idx]?.icon_name : '') || 'Sprout').trim(),
        sort_order: Number(body.sort_order) || list.length + 1,
        is_active: 1,
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.groups = list;
      persistOverview(ov);
      await sbUpsert(
        'crop_group',
        {
          group_id: item.group_id,
          group_name: item.group_name,
          description: item.description,
          icon_name: item.icon_name,
          sort_order: item.sort_order,
          is_active: 1,
        },
        'group_id'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/group/delete' && method === 'POST') {
      const { group_id } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.groups = (ov.groups || []).filter((g: any) => g.group_id !== group_id);
      persistOverview(ov);
      if (group_id) {
        await sbDelete('crop_group', `group_id=eq.${encodeURIComponent(String(group_id))}`).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/crop' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.crops) ? [...ov.crops] : [];
      const groupObj = (ov.groups || []).find((g: any) => g.group_id === body.group_id);
      const idx = list.findIndex((c) => c.crop_id === body.crop_id);
      const normalizedPlantingType = body.planting_type === '모종' ? '모종' : '씨';
      const normalizedMinTemp = body.min_temp !== undefined && body.min_temp !== '' ? Number(body.min_temp) : 10;
      const normalizedMaxTemp = body.max_temp !== undefined && body.max_temp !== '' ? Number(body.max_temp) : 32;
      const normalizedOptTemp = String(body.opt_temp ?? '18~25').trim();
      const normalizedGermTemp =
        normalizedPlantingType === '모종' ? '' : String(body.germination_temp ?? '').trim();
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        group_name: body.group_name || groupObj?.group_name || '',
        min_temp: normalizedMinTemp,
        max_temp: normalizedMaxTemp,
        opt_temp: normalizedOptTemp,
        planting_type: normalizedPlantingType,
        germination_temp: normalizedGermTemp,
        is_active: 1,
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.crops = list;
      persistOverview(ov);
      await sbUpsert(
        'crop',
        {
          crop_id: String(item.crop_id || '').trim(),
          group_id: String(item.group_id || 'GRP-LEAF').trim(),
          crop_name: String(item.crop_name || '').trim(),
          scientific_name: String(item.scientific_name || '').trim(),
          description: String(item.description || '').trim(),
          min_temp: normalizedMinTemp,
          max_temp: normalizedMaxTemp,
          opt_temp: normalizedOptTemp,
          planting_type: normalizedPlantingType,
          germination_temp: normalizedGermTemp,
          is_active: 1,
        },
        'crop_id'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/crop/delete' && method === 'POST') {
      const { crop_id } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.crops = (ov.crops || []).filter((c: any) => c.crop_id !== crop_id);
      persistOverview(ov);
      if (crop_id) {
        await sbDelete('crop', `crop_id=eq.${encodeURIComponent(String(crop_id))}`).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/cultivar' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.cultivars) ? [...ov.cultivars] : [];
      const cropObj = (ov.crops || []).find((c: any) => c.crop_id === body.crop_id);
      const idx = list.findIndex((cv) => cv.cultivar_id === body.cultivar_id);
      const normalizedPlantingType = body.planting_type === '모종' ? '모종' : '씨';
      const normalizedMinTemp =
        body.min_temp !== undefined && body.min_temp !== ''
          ? Number(body.min_temp)
          : Number(cropObj?.min_temp ?? 5);
      const normalizedMaxTemp =
        body.max_temp !== undefined && body.max_temp !== ''
          ? Number(body.max_temp)
          : Number(cropObj?.max_temp ?? 25);
      const normalizedOptTemp = String(body.opt_temp || cropObj?.opt_temp || '15~20').trim();
      const normalizedGermTemp =
        normalizedPlantingType === '모종' ? '' : String(body.germination_temp ?? '').trim();
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        crop_name: body.crop_name || cropObj?.crop_name || '',
        group_id: body.group_id || cropObj?.group_id || '',
        min_temp: normalizedMinTemp,
        max_temp: normalizedMaxTemp,
        opt_temp: normalizedOptTemp,
        planting_type: normalizedPlantingType,
        germination_temp: normalizedGermTemp,
        is_active: 1,
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.cultivars = list;
      persistOverview(ov);
      await sbUpsert(
        'cultivar',
        {
          cultivar_id: String(item.cultivar_id || '').trim(),
          crop_id: String(item.crop_id || 'CRP-CABBAGE').trim(),
          cultivar_name: String(item.cultivar_name || '').trim(),
          maturity_type: String(item.maturity_type || '중생종').trim(),
          avg_growth_days: Number(item.avg_growth_days) || 85,
          characteristics: String(item.characteristics || '').trim(),
          min_temp: normalizedMinTemp,
          max_temp: normalizedMaxTemp,
          opt_temp: normalizedOptTemp,
          planting_type: normalizedPlantingType,
          germination_temp: normalizedGermTemp,
          is_active: 1,
        },
        'cultivar_id'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/cultivar/delete' && method === 'POST') {
      const { cultivar_id } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.cultivars = (ov.cultivars || []).filter((cv: any) => cv.cultivar_id !== cultivar_id);
      persistOverview(ov);
      if (cultivar_id) {
        await sbDelete('cultivar', `cultivar_id=eq.${encodeURIComponent(String(cultivar_id))}`).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/system' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.systems) ? [...ov.systems] : [];
      const idx = list.findIndex((s) => s.system_id === body.system_id);
      const sysItem = { ...(idx >= 0 ? list[idx] : {}), ...body };
      if (idx >= 0) list[idx] = sysItem;
      else list.push(sysItem);
      ov.systems = list;
      persistOverview(ov);
      await sbUpsert(
        'cropping_system',
        {
          system_id: String(sysItem.system_id || '').trim(),
          crop_id: String(sysItem.crop_id || 'CRP-CABBAGE').trim(),
          system_name: String(sysItem.system_name || '노지 재배').trim(),
          cultivation_method: String(sysItem.cultivation_method || 'OPEN_FIELD').trim(),
          sowing_months: String(sysItem.sowing_months || '3월').trim(),
          harvest_months: String(sysItem.harvest_months || '7월').trim(),
          is_overwintering: sysItem.is_overwintering ? 1 : 0,
          base_temp_tb: Number(sysItem.base_temp_tb ?? 5),
          required_gdd: Number(sysItem.required_gdd ?? 800),
          required_raw_gdd: Number(sysItem.required_raw_gdd ?? 1200),
          opt_temp_min: Number(sysItem.opt_temp_min ?? 15),
          opt_temp_max: Number(sysItem.opt_temp_max ?? 22),
          limit_temp_min: Number(sysItem.limit_temp_min ?? 5),
          limit_temp_max: Number(sysItem.limit_temp_max ?? 26),
          damage_temp_low: Number(sysItem.damage_temp_low ?? 2),
          damage_temp_high: Number(sysItem.damage_temp_high ?? 29),
        },
        'system_id'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/taxonomy/system/delete' && method === 'POST') {
      const { system_id } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.systems = (ov.systems || []).filter((s: any) => s.system_id !== system_id);
      persistOverview(ov);
      if (system_id) {
        await sbDelete('cropping_system', `system_id=eq.${encodeURIComponent(String(system_id))}`).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/growth-types' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.growthTypeCodes) ? [...ov.growthTypeCodes] : [];
      const idx = list.findIndex((gt) => gt.type_code === body.type_code);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.growthTypeCodes = list;
      persistOverview(ov);
      await sbUpsert(
        'growth_type_code',
        {
          type_code: String(item.type_code || '').trim(),
          type_name: String(item.type_name || '').trim(),
          stage_color: String(item.stage_color || '#22a559').trim(),
          icon_type: String(item.icon_type || 'leaf').trim(),
          description: String(item.description || '').trim(),
          sort_order: Number(item.sort_order) || 1,
        },
        'type_code'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/growth-types/delete' && method === 'POST') {
      const { type_code } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.growthTypeCodes = (ov.growthTypeCodes || []).filter((gt: any) => gt.type_code !== type_code);
      persistOverview(ov);
      if (type_code) {
        await sbDelete('growth_type_code', `type_code=eq.${encodeURIComponent(String(type_code))}`).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/cultivation-stage-codes' && method === 'GET') {
      const ov = (snap.overview = snap.overview || {});
      let list = loadStoredCultivationStageCodes();
      try {
        const sbRows = await sbSelect(
          'cultivation_stage_basic_code',
          'select=*&order=crop_id.asc,stage_order.asc'
        );
        if (Array.isArray(sbRows) && sbRows.length > 0) {
          const mergedByCode = new Map<string, any>();
          for (const d of DEFAULT_CULTIVATION_STAGE_BASIC_CODES) {
            mergedByCode.set(String(d.stage_code), d);
          }
          for (const r of sbRows) {
            if (r?.stage_code) mergedByCode.set(String(r.stage_code), r);
          }
          list = saveStoredCultivationStageCodes(Array.from(mergedByCode.values()));
        }
      } catch {
        // ignore network errors
      }
      ov.cultivationStageCodes = list;
      persistOverview(ov);
      return jsonResponse({ ok: true, items: list });
    }

    if (p === '/api/cultivation-stage-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list = [...loadStoredCultivationStageCodes()];
      const resolvedCropId = String(body.crop_id || 'CRP-CABBAGE').trim();
      const cropObj = (ov.crops || []).find((c: any) => c.crop_id === resolvedCropId);
      const resolvedGroupId = String(body.group_id || cropObj?.group_id || 'GRP-LEAF').trim();
      const groupObj = (ov.groups || []).find((g: any) => g.group_id === resolvedGroupId);
      const resolvedGroupName = String(body.group_name || groupObj?.group_name || '엽채류 (잎채소)').trim();
      const resolvedCropName = String(body.crop_name || cropObj?.crop_name || '배추').trim();

      const existingForCrop = list.filter((r: any) => r.crop_id === resolvedCropId);
      const resolvedOrder =
        body.stage_order !== undefined && Number(body.stage_order) > 0
          ? Number(body.stage_order)
          : (existingForCrop.reduce((max: number, r: any) => Math.max(max, Number(r.stage_order) || 0), 0) || 0) + 1;

      const shortCropToken = resolvedCropId.replace(/^CRP-/, '').toUpperCase() || 'CROP';
      let resolvedStageCode = String(body.stage_code || '').trim();
      if (!resolvedStageCode || resolvedStageCode === 'AUTO') {
        let seq = resolvedOrder;
        let cand = `CSTG-${shortCropToken}-${String(seq).padStart(2, '0')}`;
        const codeSet = new Set(list.map((r: any) => String(r.stage_code || '').toUpperCase()));
        while (codeSet.has(cand.toUpperCase())) {
          seq++;
          cand = `CSTG-${shortCropToken}-${String(seq).padStart(2, '0')}`;
        }
        resolvedStageCode = cand;
      }

      const defaultColors = ['#0d9488', '#22a559', '#16a34a', '#d96b38', '#2563eb', '#7c3aed'];
      const resolvedColor =
        String(body.stage_color || '').trim() || defaultColors[(Math.max(1, resolvedOrder) - 1) % defaultColors.length];

      const rowData = {
        stage_code: resolvedStageCode,
        group_id: resolvedGroupId,
        group_name: resolvedGroupName,
        crop_id: resolvedCropId,
        crop_name: resolvedCropName,
        stage_order: resolvedOrder,
        stage_name: String(body.stage_name || '').trim(),
        description:
          String(body.description || '').trim() ||
          `${resolvedCropName} ${resolvedOrder}단계 (${String(body.stage_name || '').trim()}) 재배 과정 구분 기간`,
        stage_color: resolvedColor,
        updated_at: getKstNowStr(),
      };

      const idx = list.findIndex((r: any) => r.stage_code === rowData.stage_code);
      if (idx >= 0) list[idx] = { ...list[idx], ...rowData };
      else list.push(rowData);

      const savedList = saveStoredCultivationStageCodes(list);
      ov.cultivationStageCodes = savedList;
      persistOverview(ov);
      await sbUpsert('cultivation_stage_basic_code', rowData, 'stage_code').catch(() => {});
      return jsonResponse({ ok: true, saved: rowData, items: savedList });
    }

    if (p === '/api/cultivation-stage-codes/batch' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      let list = [...loadStoredCultivationStageCodes()];
      const resolvedCropId = String(body.crop_id || 'CRP-CABBAGE').trim();
      const cropObj = (ov.crops || []).find((c: any) => c.crop_id === resolvedCropId);
      const resolvedGroupId = String(body.group_id || cropObj?.group_id || 'GRP-LEAF').trim();
      const groupObj = (ov.groups || []).find((g: any) => g.group_id === resolvedGroupId);
      const resolvedGroupName = String(groupObj?.group_name || '엽채류 (잎채소)').trim();
      const resolvedCropName = String(cropObj?.crop_name || '배추').trim();

      if (body.replace_crop_stages) {
        list = list.filter((r: any) => r.crop_id !== resolvedCropId);
      }

      const codeSet = new Set(list.map((r: any) => String(r.stage_code || '').toUpperCase()));
      const shortCropToken = resolvedCropId.replace(/^CRP-/, '').toUpperCase() || 'CROP';
      const defaultColors = ['#0d9488', '#22a559', '#16a34a', '#d96b38', '#2563eb', '#7c3aed'];
      const nowKst = getKstNowStr();

      const savedRows: any[] = [];
      const stageList = Array.isArray(body.stages) ? body.stages : [];
      for (let i = 0; i < stageList.length; i++) {
        const s = stageList[i];
        const sName = String(s?.stage_name || '').trim();
        if (!sName) continue;
        const sOrder = Number(s?.stage_order) > 0 ? Number(s.stage_order) : i + 1;
        let sCode = String(s?.stage_code || '').trim();
        if (!sCode || sCode === 'AUTO') {
          let seq = sOrder;
          let cand = `CSTG-${shortCropToken}-${String(seq).padStart(2, '0')}`;
          while (codeSet.has(cand.toUpperCase())) {
            seq++;
            cand = `CSTG-${shortCropToken}-${String(seq).padStart(2, '0')}`;
          }
          sCode = cand;
        }
        codeSet.add(sCode.toUpperCase());
        const sColor =
          String(s?.stage_color || '').trim() || defaultColors[(Math.max(1, sOrder) - 1) % defaultColors.length];
        const sDesc =
          String(s?.description || '').trim() ||
          `${resolvedCropName} ${sOrder}단계 (${sName}) 재배 과정 구분 기간`;
        const rowData = {
          stage_code: sCode,
          group_id: resolvedGroupId,
          group_name: resolvedGroupName,
          crop_id: resolvedCropId,
          crop_name: resolvedCropName,
          stage_order: sOrder,
          stage_name: sName,
          description: sDesc,
          stage_color: sColor,
          updated_at: nowKst,
        };
        const existingIdx = list.findIndex((r: any) => r.stage_code === rowData.stage_code);
        if (existingIdx >= 0) list[existingIdx] = rowData;
        else list.push(rowData);
        savedRows.push(rowData);
      }

      const savedList = saveStoredCultivationStageCodes(list);
      ov.cultivationStageCodes = savedList;
      persistOverview(ov);
      if (savedRows.length > 0) {
        await sbUpsert('cultivation_stage_basic_code', savedRows, 'stage_code').catch(() => {});
      }
      return jsonResponse({ ok: true, savedRows, items: savedList });
    }

    if (p === '/api/cultivation-stage-codes/delete' && method === 'POST') {
      const { stage_code } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list = loadStoredCultivationStageCodes().filter((r: any) => r.stage_code !== stage_code);
      const savedList = saveStoredCultivationStageCodes(list);
      ov.cultivationStageCodes = savedList;
      persistOverview(ov);
      if (stage_code) {
        await sbDelete(
          'cultivation_stage_basic_code',
          `stage_code=eq.${encodeURIComponent(String(stage_code))}`
        ).catch(() => {});
      }
      return jsonResponse({ ok: true, items: savedList });
    }

    if (p === '/api/growth-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.growthProcessCodes) ? [...ov.growthProcessCodes] : [];
      const idx = list.findIndex((gc) => gc.process_code === body.process_code);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.growthProcessCodes = list;
      persistOverview(ov);
      await sbUpsert(
        'growth_process_code',
        {
          process_code: String(item.process_code || '').trim(),
          process_name: String(item.process_name || '').trim(),
          process_type: String(item.process_type || 'WORK').trim(),
          description: String(item.description || '').trim(),
          sort_order: Number(item.sort_order) || 1,
        },
        'process_code'
      ).catch(() => {});
      return jsonResponse({ ok: true });
    }

    if (p === '/api/growth-codes/delete' && method === 'POST') {
      const { process_code } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      ov.growthProcessCodes = (ov.growthProcessCodes || []).filter((gc: any) => gc.process_code !== process_code);
      persistOverview(ov);
      if (process_code) {
        await sbDelete(
          'growth_process_code',
          `process_code=eq.${encodeURIComponent(String(process_code))}`
        ).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/fertilizer-category-codes' && method === 'GET') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse({ items: ov.fertilizerCategoryCodes || [] });
    }

    if (p === '/api/fertilizer-category-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.fertilizerCategoryCodes) ? [...ov.fertilizerCategoryCodes] : [];
      const idx = list.findIndex((c) => c.category_code === body.category_code);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        main_type: resolveFertilizerMainType(body.sub_type_name || body.category_name || body.category_code, body.main_type),
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
        _updatedAt: Date.now(),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.fertilizerCategoryCodes = list;
      unmarkCatCodeDeleted('fertilizer_category_code', item.category_code, item.category_name);
      await sbUpsert(
        'fertilizer_category_code',
        {
          category_code: item.category_code,
          category_name: item.category_name || item.sub_type_name || item.category_code,
          description: item.description || '',
          sort_order: Number(item.sort_order) || 1,
        },
        'category_code'
      );
      persistOverview(ov);
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/fertilizer-category-codes/delete' && method === 'POST') {
      const { category_code, category_name } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const targetItem = (ov.fertilizerCategoryCodes || []).find(
        (c: any) => (c.category_code || c.code) === category_code
      );
      const targetName = category_name || targetItem?.category_name || targetItem?.sub_type_name || targetItem?.name || '';
      markCatCodeDeleted('fertilizer_category_code', category_code, targetName);
      const keepFilter = (c: any) =>
        (c?.category_code || c?.code) !== category_code &&
        (!targetName || (c?.category_name || c?.sub_type_name || c?.name) !== targetName);
      ov.fertilizerCategoryCodes = (ov.fertilizerCategoryCodes || []).filter(keepFilter);
      if (snap.fertilizer && Array.isArray(snap.fertilizer.fertilizerCategories)) {
        snap.fertilizer.fertilizerCategories = snap.fertilizer.fertilizerCategories.filter(keepFilter);
      }
      await sbDelete('fertilizer_category_code', `category_code=eq.${encodeURIComponent(category_code)}`);
      if (targetName) {
        await sbDelete('fertilizer_category_code', `category_name=eq.${encodeURIComponent(targetName)}`);
      }
      persistOverview(ov);
      await syncOverviewAndAgroCategories(true);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/nutrient-category-codes' && method === 'GET') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse({ items: ov.nutrientCategoryCodes || [] });
    }

    if (p === '/api/nutrient-category-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.nutrientCategoryCodes) ? [...ov.nutrientCategoryCodes] : [];
      const idx = list.findIndex((c) => c.category_code === body.category_code);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
        _updatedAt: Date.now(),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.nutrientCategoryCodes = list;
      unmarkCatCodeDeleted('nutrient_category_code', item.category_code, item.category_name);
      await sbUpsert(
        'nutrient_category_code',
        {
          category_code: item.category_code,
          category_name: item.category_name || item.category_code,
          description: item.description || '',
          sort_order: Number(item.sort_order) || 1,
        },
        'category_code'
      );
      persistOverview(ov);
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/nutrient-category-codes/delete' && method === 'POST') {
      const { category_code, category_name } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const targetItem = (ov.nutrientCategoryCodes || []).find(
        (c: any) => (c.category_code || c.code) === category_code
      );
      const targetName = category_name || targetItem?.category_name || targetItem?.name || '';
      markCatCodeDeleted('nutrient_category_code', category_code, targetName);
      const keepFilter = (c: any) =>
        (c?.category_code || c?.code) !== category_code &&
        (!targetName || (c?.category_name || c?.name) !== targetName);
      ov.nutrientCategoryCodes = (ov.nutrientCategoryCodes || []).filter(keepFilter);
      if (snap.nutrient && Array.isArray(snap.nutrient.nutrientCategories)) {
        snap.nutrient.nutrientCategories = snap.nutrient.nutrientCategories.filter(keepFilter);
      }
      await sbDelete('nutrient_category_code', `category_code=eq.${encodeURIComponent(category_code)}`);
      if (targetName) {
        await sbDelete('nutrient_category_code', `category_name=eq.${encodeURIComponent(targetName)}`);
      }
      persistOverview(ov);
      await syncOverviewAndAgroCategories(true);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/pesticide-category-codes' && method === 'GET') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse({ items: ov.pesticideCategoryCodes || [] });
    }

    if (p === '/api/pesticide-category-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.pesticideCategoryCodes) ? [...ov.pesticideCategoryCodes] : [];
      const idx = list.findIndex((c) => c.category_code === body.category_code);
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
        _updatedAt: Date.now(),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.pesticideCategoryCodes = list;
      unmarkCatCodeDeleted('pesticide_category_code', item.category_code, item.category_name);
      await sbUpsert(
        'pesticide_category_code',
        {
          category_code: item.category_code,
          category_name: item.category_name || item.category_code,
          description: item.description || '',
          sort_order: Number(item.sort_order) || 1,
        },
        'category_code'
      );
      persistOverview(ov);
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/pesticide-category-codes/delete' && method === 'POST') {
      const { category_code, category_name } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const targetItem = (ov.pesticideCategoryCodes || []).find(
        (c: any) => (c.category_code || c.code) === category_code
      );
      const targetName = category_name || targetItem?.category_name || targetItem?.name || '';
      markCatCodeDeleted('pesticide_category_code', category_code, targetName);
      const keepFilter = (c: any) =>
        (c?.category_code || c?.code) !== category_code &&
        (!targetName || (c?.category_name || c?.name) !== targetName);
      ov.pesticideCategoryCodes = (ov.pesticideCategoryCodes || []).filter(keepFilter);
      if (snap.pesticide && Array.isArray(snap.pesticide.pesticideCategories)) {
        snap.pesticide.pesticideCategories = snap.pesticide.pesticideCategories.filter(keepFilter);
      }
      await sbDelete('pesticide_category_code', `category_code=eq.${encodeURIComponent(category_code)}`);
      if (targetName) {
        await sbDelete('pesticide_category_code', `category_name=eq.${encodeURIComponent(targetName)}`);
      }
      persistOverview(ov);
      await syncOverviewAndAgroCategories(true);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/seed-category-codes' && method === 'GET') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse({ items: ov.seedCategoryCodes || [] });
    }

    if (p === '/api/seed-category-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.seedCategoryCodes) ? [...ov.seedCategoryCodes] : [];
      const idx = list.findIndex((c) => c.category_code === body.category_code);
      const prevName = idx >= 0 ? list[idx].category_name || list[idx].name : '';
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
        _updatedAt: Date.now(),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.seedCategoryCodes = list;
      unmarkCatCodeDeleted('seed_category_code', item.category_code, item.category_name);
      if (snap.seed && Array.isArray(snap.seed.allItems) && body.category_name) {
        snap.seed.allItems = snap.seed.allItems.map((it: any) =>
          it.category_code === body.category_code || (prevName && it.sub_type === prevName)
            ? { ...it, category_code: body.category_code, sub_type: body.category_name, sub_type_name: body.category_name }
            : it
        );
        snap.seed.items = snap.seed.allItems;
      }
      await sbUpsert(
        'seed_category_code',
        {
          category_code: item.category_code,
          category_name: item.category_name || item.category_code,
          description: item.description || '',
          sort_order: Number(item.sort_order) || 1,
        },
        'category_code'
      );
      persistOverview(ov);
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/seed-category-codes/delete' && method === 'POST') {
      const { category_code, category_name } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const targetItem = (ov.seedCategoryCodes || []).find(
        (c: any) => (c.category_code || c.code) === category_code
      );
      const targetName = category_name || targetItem?.category_name || targetItem?.name || '';
      markCatCodeDeleted('seed_category_code', category_code, targetName);
      const keepFilter = (c: any) =>
        (c?.category_code || c?.code) !== category_code &&
        (!targetName || (c?.category_name || c?.name) !== targetName);
      ov.seedCategoryCodes = (ov.seedCategoryCodes || []).filter(keepFilter);
      if (snap.seed && Array.isArray(snap.seed.seedCategories)) {
        snap.seed.seedCategories = snap.seed.seedCategories.filter(keepFilter);
      }
      await sbDelete('seed_category_code', `category_code=eq.${encodeURIComponent(category_code)}`);
      if (targetName) {
        await sbDelete('seed_category_code', `category_name=eq.${encodeURIComponent(targetName)}`);
      }
      persistOverview(ov);
      await syncOverviewAndAgroCategories(true);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/seedling-category-codes' && method === 'GET') {
      const ov = await syncOverviewAndAgroCategories(true);
      return jsonResponse({ items: ov.seedlingCategoryCodes || [] });
    }

    if (p === '/api/seedling-category-codes' && method === 'POST') {
      const body = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const list: any[] = Array.isArray(ov.seedlingCategoryCodes) ? [...ov.seedlingCategoryCodes] : [];
      const idx = list.findIndex((c) => c.category_code === body.category_code);
      const prevName = idx >= 0 ? list[idx].category_name || list[idx].name : '';
      const item = {
        ...(idx >= 0 ? list[idx] : {}),
        ...body,
        sort_order: Number(body.sort_order) || (idx >= 0 ? list[idx].sort_order : list.length + 1),
        _updatedAt: Date.now(),
      };
      if (idx >= 0) list[idx] = item;
      else list.push(item);
      ov.seedlingCategoryCodes = list;
      unmarkCatCodeDeleted('seedling_category_code', item.category_code, item.category_name);
      if (snap.seedling && Array.isArray(snap.seedling.allItems) && body.category_name) {
        snap.seedling.allItems = snap.seedling.allItems.map((it: any) =>
          it.category_code === body.category_code || (prevName && it.sub_type === prevName)
            ? { ...it, category_code: body.category_code, sub_type: body.category_name, sub_type_name: body.category_name }
            : it
        );
        snap.seedling.items = snap.seedling.allItems;
      }
      await sbUpsert(
        'seedling_category_code',
        {
          category_code: item.category_code,
          category_name: item.category_name || item.category_code,
          description: item.description || '',
          sort_order: Number(item.sort_order) || 1,
        },
        'category_code'
      );
      persistOverview(ov);
      await syncOverviewAndAgroCategories(false);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/seedling-category-codes/delete' && method === 'POST') {
      const { category_code, category_name } = parseBody(init);
      const ov = (snap.overview = snap.overview || {});
      const targetItem = (ov.seedlingCategoryCodes || []).find(
        (c: any) => (c.category_code || c.code) === category_code
      );
      const targetName = category_name || targetItem?.category_name || targetItem?.name || '';
      markCatCodeDeleted('seedling_category_code', category_code, targetName);
      const keepFilter = (c: any) =>
        (c?.category_code || c?.code) !== category_code &&
        (!targetName || (c?.category_name || c?.name) !== targetName);
      ov.seedlingCategoryCodes = (ov.seedlingCategoryCodes || []).filter(keepFilter);
      if (snap.seedling && Array.isArray(snap.seedling.seedlingCategories)) {
        snap.seedling.seedlingCategories = snap.seedling.seedlingCategories.filter(keepFilter);
      }
      await sbDelete('seedling_category_code', `category_code=eq.${encodeURIComponent(category_code)}`);
      if (targetName) {
        await sbDelete('seedling_category_code', `category_name=eq.${encodeURIComponent(targetName)}`);
      }
      persistOverview(ov);
      await syncOverviewAndAgroCategories(true);
      return jsonResponse({ ok: true });
    }

    // 3. 회원 인증 (cloudbae@naver.com / 1234 로그인, 회원가입, 비밀번호 찾기) 및 마이페이지 API (Supabase DB Single Source of Truth)
    const getDefaultCloudBaeMember = () => ({
      member_id: 'MEM-CLOUDBAE',
      email: 'CloudBae@naver.com',
      password: '1234',
      signup_type: 'EMAIL',
      name: '배철민',
      nickname: 'CloudBae',
      gender: '남성',
      birth_date: '1978-05-15',
      age: 48,
      road_address: '충청북도 충주시 충원대로 268 (단월동)',
      road_address_detail: '한팜스마트농원 101호',
      postal_code: '27481',
      phone: '010-2026-0109',
      ...(snap.mypage?.member || {}),
    });

    const getStoredMembers = (): any[] => {
      try {
        const raw = localStorage.getItem(MEMBERS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore
      }
      return [getDefaultCloudBaeMember()];
    };

    const saveStoredMembers = (list: any[]) => {
      try {
        localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // ignore
      }
    };

    const toDbMemberRow = (m: any) => ({
      member_id: String(m.member_id || 'MEM-CLOUDBAE').trim(),
      email: String(m.email || 'CloudBae@naver.com').trim(),
      password: String(m.password || '1234').trim(),
      signup_type: String(m.signup_type || 'EMAIL').trim(),
      name: String(m.name || '배철민').trim(),
      nickname: String(m.nickname || 'CloudBae').trim(),
      gender: String(m.gender || '남성').trim(),
      birth_date: String(m.birth_date || '1978-05-15').trim(),
      age: Number(m.age) || 48,
      road_address: String(m.road_address || '충청북도 충주시 충원대로 268 (단월동)').trim(),
      road_address_detail: String(m.road_address_detail || '').trim(),
      postal_code: String(m.postal_code || '27481').trim(),
      road_code: String(m.road_code || '').trim(),
      bjd_code: String(m.bjd_code || '').trim(),
      sido: String(m.sido || '').trim(),
      sigungu: String(m.sigungu || '').trim(),
      eupmyeondong: String(m.eupmyeondong || '').trim(),
      jibun_address: String(m.jibun_address || '').trim(),
      phone: String(m.phone || '010-2026-0109').trim(),
      created_at: String(m.created_at || getKstNowStr()).trim(),
    });

    // 디바이스/브라우저 간 통합 UI 동기화 상태 조회·저장 API (Supabase member_ui_sync_state 단일 진실 공급원)
    if (p === '/api/client-sync-state' && method === 'GET') {
      const email = (u.searchParams.get('email') || 'CloudBae@naver.com').trim();
      const states: Record<string, any> = {};
      const stateMeta: Record<string, { isScoped: boolean; updatedAt: string }> = {};
      try {
        const remoteRows = await sbSelect(
          'member_ui_sync_state',
          `select=*&member_email=ilike.${encodeURIComponent(email)}`
        );
        if (Array.isArray(remoteRows)) {
          for (const r of remoteRows) {
            if (r?.state_key) {
              const rawKeyStr = String(r.state_key);
              const isScoped = rawKeyStr.includes('::');
              const cleanKey = isScoped
                ? rawKeyStr.split('::').slice(1).join('::')
                : rawKeyStr;
              const rowUpdated = String(r.updated_at || '');
              const prevMeta = stateMeta[cleanKey];
              if (
                prevMeta &&
                ((prevMeta.isScoped && !isScoped) ||
                  (prevMeta.isScoped === isScoped && prevMeta.updatedAt > rowUpdated))
              ) {
                continue;
              }
              try {
                states[cleanKey] = JSON.parse(r.state_json || '{}');
                stateMeta[cleanKey] = { isScoped, updatedAt: rowUpdated };
              } catch {
                states[cleanKey] = null;
              }
            }
          }
          // Supabase DB 값으로 localStorage 동기화
          if (states.stage_item_completions_v2 && typeof states.stage_item_completions_v2 === 'object') {
            localStorage.setItem(
              'hanfarm_stage_item_completions_v2',
              JSON.stringify(states.stage_item_completions_v2)
            );
          }
          if (Array.isArray(states.deleted_request_keys_v2)) {
            localStorage.setItem(
              'hanfarm_deleted_request_keys_v2',
              JSON.stringify(states.deleted_request_keys_v2)
            );
          }
          if (Array.isArray(states.deleted_confirmed_schedules_v1)) {
            localStorage.setItem(
              'hanfarm_deleted_confirmed_schedules_v1',
              JSON.stringify(states.deleted_confirmed_schedules_v1)
            );
          }
          if (Array.isArray(states.deleted_schedule_keys_v1)) {
            localStorage.setItem(
              'hanfarm_deleted_schedule_keys_v1',
              JSON.stringify(states.deleted_schedule_keys_v1)
            );
          }
          if (Array.isArray(states.mypage_cart_items_v1)) {
            localStorage.setItem(
              'hanfarm_mypage_cart_items_v1',
              JSON.stringify(states.mypage_cart_items_v1)
            );
          }
          if (states.stage_purchase_history_v1 && typeof states.stage_purchase_history_v1 === 'object') {
            localStorage.setItem(
              'hanfarm_stage_purchase_history_v1',
              JSON.stringify(states.stage_purchase_history_v1)
            );
          }
          if (states.schedule_generation_module_v1 && typeof states.schedule_generation_module_v1 === 'object') {
            saveScheduleGenerationModuleToStorage(states.schedule_generation_module_v1);
          }
        }
      } catch {
        // ignore network errors
      }
      return jsonResponse({ ok: true, email, states });
    }

    if (p === '/api/client-sync-state' && method === 'POST') {
      const body = parseBody(init);
      const email = String(body.email || 'CloudBae@naver.com').trim();
      const rawStateKey = String(body.state_key || '').trim();
      const stateValue = body.state_value !== undefined ? body.state_value : {};
      const nowStr = getKstNowStr();
      let synced = false;
      if (rawStateKey) {
        const cleanKey = rawStateKey.includes('::')
          ? rawStateKey.split('::').slice(1).join('::')
          : rawStateKey;
        const scopedStateKey = `${email.toLowerCase()}::${cleanKey}`;
        const jsonStr = typeof stateValue === 'string' ? stateValue : JSON.stringify(stateValue);
        try {
          if (cleanKey === 'stage_item_completions_v2') {
            localStorage.setItem('hanfarm_stage_item_completions_v2', jsonStr);
          } else if (cleanKey === 'deleted_request_keys_v2') {
            localStorage.setItem('hanfarm_deleted_request_keys_v2', jsonStr);
          } else if (cleanKey === 'deleted_confirmed_schedules_v1') {
            localStorage.setItem('hanfarm_deleted_confirmed_schedules_v1', jsonStr);
          } else if (cleanKey === 'deleted_schedule_keys_v1') {
            localStorage.setItem('hanfarm_deleted_schedule_keys_v1', jsonStr);
          } else if (cleanKey === 'mypage_cart_items_v1') {
            localStorage.setItem('hanfarm_mypage_cart_items_v1', jsonStr);
          } else if (cleanKey === 'stage_purchase_history_v1') {
            localStorage.setItem('hanfarm_stage_purchase_history_v1', jsonStr);
          } else if (cleanKey === SCHEDULE_GEN_MODULE_SYNC_KEY) {
            localStorage.setItem(SCHEDULE_GEN_MODULE_STORAGE_KEY, jsonStr);
          }
        } catch {
          // ignore
        }
        synced = await sbUpsert(
          'member_ui_sync_state',
          {
            state_key: scopedStateKey,
            member_email: email,
            state_json: jsonStr,
            updated_at: nowStr,
          },
          'state_key'
        );
        if (email.toLowerCase() === 'cloudbae@naver.com') {
          await sbUpsert(
            'member_ui_sync_state',
            {
              state_key: cleanKey,
              member_email: email,
              state_json: jsonStr,
              updated_at: nowStr,
            },
            'state_key'
          ).catch(() => {});
        }
      }
      return jsonResponse({ ok: true, synced, state_key: rawStateKey, updated_at: nowStr });
    }

    if (p === '/api/schedule-generation-module' && method === 'GET') {
      let config = loadScheduleGenerationModuleFromStorage();
      try {
        const remoteRows = await sbSelect(
          'member_ui_sync_state',
          `select=*&state_key=eq.${encodeURIComponent(SCHEDULE_GEN_MODULE_SYNC_KEY)}`
        );
        if (Array.isArray(remoteRows) && remoteRows[0]?.state_json) {
          const parsed = JSON.parse(remoteRows[0].state_json);
          config = saveScheduleGenerationModuleToStorage(parsed);
        }
      } catch {
        // ignore network errors
      }
      return jsonResponse({ ok: true, config });
    }

    if (p === '/api/schedule-generation-module' && method === 'POST') {
      const body = parseBody(init);
      const nowStr = getKstNowStr();
      const nextConfig = saveScheduleGenerationModuleToStorage({
        ...(body.config || body),
        updated_at: nowStr,
        updated_by: String(body.updated_by || body.config?.updated_by || '관리자 (선택모듈 적용)'),
      });
      await sbUpsert(
        'member_ui_sync_state',
        {
          state_key: SCHEDULE_GEN_MODULE_SYNC_KEY,
          member_email: 'CloudBae@naver.com',
          state_json: JSON.stringify(nextConfig),
          updated_at: nowStr,
        },
        'state_key'
      );
      return jsonResponse({ ok: true, config: nextConfig });
    }

    // Supabase DB에서 최신 회원·재배지·작물플랜·재배일정요청·주문내역·삭제키를 실시간 조회하여 snap.mypage 및 localStorage 동기화 (Supabase DB = Single Source of Truth)
    const syncMyPageFromSupabase = async (emailInput = 'CloudBae@naver.com') => {
      const mp = (snap.mypage = snap.mypage || {});
      const targetEmailLower = String(emailInput || 'CloudBae@naver.com').trim().toLowerCase();
      try {
        const [sbMembers, sbLands, sbPlans, sbReqs, sbOrders, sbSyncRows] = await Promise.all([
          sbSelect('user_member', 'select=*'),
          sbSelect('member_farmland', 'select=*&order=created_at.asc'),
          sbSelect('member_crop_plan', 'select=*&order=crop_plan_id.asc'),
          sbSelect('member_schedule_request', 'select=*&order=requested_at.desc'),
          sbSelect('member_agro_order', 'select=*&order=ordered_at.desc'),
          sbSelect('member_ui_sync_state', 'select=*'),
        ]);

        let deletedRequestKeysSet = new Set<string>();
        let deletedConfirmedKeysSet = new Set<string>();
        if (Array.isArray(sbSyncRows)) {
          const pickedSyncByCleanKey: Record<
            string,
            { isScoped: boolean; updatedAt: string; stateJson: string }
          > = {};
          for (const sr of sbSyncRows) {
            const rowEmailLower = String(sr?.member_email || '').trim().toLowerCase();
            if (rowEmailLower && rowEmailLower !== targetEmailLower) continue;
            const rawKeyStr = String(sr?.state_key || '');
            const isScoped = rawKeyStr.includes('::');
            const cleanKey = isScoped
              ? rawKeyStr.split('::').slice(1).join('::')
              : rawKeyStr;
            const rowUpdated = String(sr?.updated_at || '');
            const prevPicked = pickedSyncByCleanKey[cleanKey];
            if (
              prevPicked &&
              ((prevPicked.isScoped && !isScoped) ||
                (prevPicked.isScoped === isScoped && prevPicked.updatedAt > rowUpdated))
            ) {
              continue;
            }
            pickedSyncByCleanKey[cleanKey] = {
              isScoped,
              updatedAt: rowUpdated,
              stateJson: String(sr?.state_json || ''),
            };
          }
          for (const [cleanKey, picked] of Object.entries(pickedSyncByCleanKey)) {
            const stateJsonStr = picked.stateJson;
            if (cleanKey === 'deleted_request_keys_v2') {
              try {
                const parsedDel = JSON.parse(stateJsonStr || '[]');
                if (Array.isArray(parsedDel)) {
                  deletedRequestKeysSet = new Set(parsedDel.map((k) => String(k)));
                  localStorage.setItem('hanfarm_deleted_request_keys_v2', JSON.stringify(parsedDel));
                }
              } catch {
                // ignore
              }
            } else if (cleanKey === 'deleted_confirmed_schedules_v1') {
              try {
                const parsedDel = JSON.parse(stateJsonStr || '[]');
                if (Array.isArray(parsedDel)) {
                  deletedConfirmedKeysSet = new Set(parsedDel.map((k) => String(k)));
                  localStorage.setItem('hanfarm_deleted_confirmed_schedules_v1', JSON.stringify(parsedDel));
                }
              } catch {
                // ignore
              }
            } else if (cleanKey === 'stage_item_completions_v2') {
              try {
                const parsedComp = JSON.parse(stateJsonStr || '{}');
                if (parsedComp && typeof parsedComp === 'object') {
                  localStorage.setItem('hanfarm_stage_item_completions_v2', JSON.stringify(parsedComp));
                }
              } catch {
                // ignore
              }
            } else if (cleanKey === 'mypage_cart_items_v1') {
              try {
                const parsedCart = JSON.parse(stateJsonStr || '[]');
                if (Array.isArray(parsedCart)) {
                  localStorage.setItem('hanfarm_mypage_cart_items_v1', JSON.stringify(parsedCart));
                }
              } catch {
                // ignore
              }
            } else if (cleanKey === 'stage_purchase_history_v1') {
              try {
                const parsedHist = JSON.parse(stateJsonStr || '[]');
                if (parsedHist && typeof parsedHist === 'object') {
                  localStorage.setItem('hanfarm_stage_purchase_history_v1', JSON.stringify(parsedHist));
                }
              } catch {
                // ignore
              }
            }
          }
        }

        // Supabase user_member를 Single Source of Truth로 반영
        const mergedMembers: any[] = Array.isArray(sbMembers) && sbMembers.length > 0 ? [...sbMembers] : getStoredMembers();
        if (Array.isArray(sbMembers) && sbMembers.length > 0) {
          saveStoredMembers(mergedMembers);
        }
        if (mergedMembers.length > 0) {
          const matchedMember =
            mergedMembers.find(
              (m: any) => String(m.email || '').toLowerCase() === targetEmailLower
            ) ||
            (targetEmailLower === 'cloudbae@naver.com'
              ? mergedMembers.find(
                  (m: any) => String(m.email || '').toLowerCase() === 'cloudbae@naver.com'
                ) || mergedMembers[0]
              : null);
          if (matchedMember) {
            mp.member = matchedMember;
          }
        }
        // Supabase member_farmland를 Single Source of Truth로 반영 (브라우저 localStorage 잔여 항목 병합 금지)
        if (Array.isArray(sbLands)) {
          mp.farmlands = sbLands;
        }
        // Supabase member_crop_plan을 Single Source of Truth로 반영 (브라우저 localStorage 잔여 항목 병합 금지)
        if (Array.isArray(sbPlans)) {
          const validPlans = sbPlans.filter(
            (cp: any) =>
              !deletedRequestKeysSet.has(String(cp.crop_plan_id || '')) &&
              !deletedRequestKeysSet.has(String(cp.request_no || '')) &&
              !deletedConfirmedKeysSet.has(String(cp.crop_plan_id || '')) &&
              !deletedConfirmedKeysSet.has(String(cp.request_no || ''))
          );
          const seenReqNos = new Set<string>();
          const seenPlanIds = new Set<string>();
          const dedupedPlans: any[] = [];
          const duplicatePlanIdsToDelete: string[] = [];
          for (const cp of validPlans) {
            const rNo = String(cp?.request_no || '').trim();
            const pId = String(cp?.crop_plan_id || '').trim();
            if ((rNo && seenReqNos.has(rNo)) || (pId && seenPlanIds.has(pId))) {
              if (pId && !seenPlanIds.has(pId)) duplicatePlanIdsToDelete.push(pId);
              continue;
            }
            if (rNo) seenReqNos.add(rNo);
            if (pId) seenPlanIds.add(pId);
            dedupedPlans.push(cp);
          }
          mp.cropPlans = dedupedPlans;
          for (const dupId of duplicatePlanIdsToDelete) {
            sbDelete('member_crop_plan', `crop_plan_id=eq.${encodeURIComponent(dupId)}`).catch(() => {});
          }
        }
        // Supabase member_schedule_request를 Single Source of Truth로 반영 (브라우저 localStorage 잔여 항목 병합 금지)
        if (Array.isArray(sbReqs)) {
          const validReqs = sbReqs.filter(
            (r: any) => !deletedRequestKeysSet.has(String(r.request_no || ''))
          );
          const seenR = new Set<string>();
          const dedupedReqs: any[] = [];
          for (const r of validReqs) {
            const rNo = String(r?.request_no || '').trim();
            if (!rNo || seenR.has(rNo)) continue;
            seenR.add(rNo);
            dedupedReqs.push(r);
          }
          mp.scheduleRequests = dedupedReqs;
          snap.scheduleRequests = { items: dedupedReqs, total: dedupedReqs.length };
        }
        if (Array.isArray(sbOrders)) {
          mp.orders = sbOrders.map((ord: any) => {
            let orderItems = Array.isArray(ord.orderItems) ? ord.orderItems : [];
            if (orderItems.length === 0 && typeof ord.items_json === 'string' && ord.items_json.trim()) {
              try {
                const parsed = JSON.parse(ord.items_json);
                if (Array.isArray(parsed)) orderItems = parsed;
              } catch {
                // ignore
              }
            }
            return {
              ...ord,
              orderItems,
            };
          });
        }
        persistMyPage(mp);
      } catch {
        // ignore network errors and fall back to snap.mypage
      }
      return mp;
    };

    const buildFilteredMyPageResponse = (mpInput: any, emailHint?: string) => {
      const mp = mpInput || snap.mypage || {};
      const members = getStoredMembers();
      const rawTarget = String(emailHint || mp.member?.email || 'CloudBae@naver.com').trim();
      const targetEmail = rawTarget.toLowerCase();
      const isCloudBae = targetEmail === 'cloudbae@naver.com' || targetEmail === 'cloudbae';

      const matchedMember =
        members.find((m: any) => String(m.email || '').toLowerCase() === targetEmail) ||
        (mp.member && String(mp.member.email || '').toLowerCase() === targetEmail ? mp.member : null) ||
        (isCloudBae ? getDefaultCloudBaeMember() : { ...(mp.member || {}), email: rawTarget, name: mp.member?.name || rawTarget });

      const allFarmlands = Array.isArray(mp.farmlands) ? mp.farmlands : [];
      const allCropPlans = Array.isArray(mp.cropPlans) ? mp.cropPlans : [];
      const allOrders = Array.isArray(mp.orders) ? mp.orders : [];
      const allScheduleReqs = Array.isArray(mp.scheduleRequests)
        ? mp.scheduleRequests
        : Array.isArray(snap.scheduleRequests?.items)
        ? snap.scheduleRequests.items
        : [];

      const memberFarmlands = allFarmlands.filter((f: any) =>
        isCloudBae
          ? !f.email || String(f.email).toLowerCase() === 'cloudbae@naver.com'
          : String(f.email || '').toLowerCase() === targetEmail
      );
      const memberCropPlans = allCropPlans.filter((c: any) =>
        isCloudBae
          ? !c.email || String(c.email).toLowerCase() === 'cloudbae@naver.com'
          : String(c.email || '').toLowerCase() === targetEmail
      );
      const memberScheduleRequests = allScheduleReqs.filter((r: any) =>
        isCloudBae
          ? !r.member_id ||
            String(r.member_id).toLowerCase().includes('cloudbae') ||
            String(r.member_id).includes('배철민')
          : String(r.member_id || r.email || '').toLowerCase().includes(targetEmail)
      );
      const memberOrders = allOrders.filter((o: any) =>
        isCloudBae
          ? !o.email || String(o.email).toLowerCase() === 'cloudbae@naver.com'
          : String(o.email || '').toLowerCase() === targetEmail
      );

      return {
        ok: true,
        ...mp,
        member: matchedMember,
        farmlands: memberFarmlands,
        cropPlans: memberCropPlans,
        scheduleRequests: memberScheduleRequests,
        orders: memberOrders,
      };
    };

    if (p === '/api/auth/check-email') {
      const email = (u.searchParams.get('email') || '').trim().toLowerCase();
      if (!email) {
        return jsonResponse({ ok: false, available: false, message: '이메일 주소를 입력해 주세요.' }, 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse(
          {
            ok: false,
            available: false,
            message: '올바른 이메일 주소 형식으로 입력해 주세요. (예: user@example.com)',
          },
          400
        );
      }
      const sbMembers = await sbSelect('user_member', 'select=email');
      const localMembers = getStoredMembers();
      const members = Array.isArray(sbMembers) && sbMembers.length > 0 ? [...sbMembers, ...localMembers] : localMembers;
      const exists =
        email === 'cloudbae@naver.com' ||
        members.some((m) => String(m.email || '').toLowerCase() === email);
      return jsonResponse({
        ok: true,
        available: !exists,
        message: exists ? '이미 가입된 이메일입니다.' : '사용 가능한 이메일입니다.',
      });
    }

    if (p === '/api/auth/login') {
      const body = parseBody(init);
      const loginType = String(body.login_type || 'EMAIL').toUpperCase();
      const rawEmail = String(body.email || '').trim();
      const password = String(body.password || '').trim();
      await syncMyPageFromSupabase(rawEmail || 'CloudBae@naver.com');
      const members = getStoredMembers();

      if (loginType === 'GOOGLE_GMAIL') {
        const gmailEmail = rawEmail || 'cloudbae.farm@gmail.com';
        const existing = members.find((m) => String(m.email || '').toLowerCase() === gmailEmail.toLowerCase());
        if (existing) {
          const mp = snap.mypage || {};
          return jsonResponse(buildFilteredMyPageResponse(mp, existing.email));
        }
        return jsonResponse({
          ok: true,
          needSignup: true,
          suggestedEmail: gmailEmail,
          suggestedName: gmailEmail.split('@')[0],
          message: 'Google Gmail 계정이 확인되었습니다. 기본 회원정보를 확인 후 가입을 완료해 주세요.',
        });
      }

      const normalizedEmail =
        !rawEmail || rawEmail.toLowerCase() === 'cloudbae' || rawEmail.toLowerCase() === 'cloudbae@naver.com'
          ? 'CloudBae@naver.com'
          : rawEmail;

      const found =
        members.find((m) => String(m.email || '').toLowerCase() === normalizedEmail.toLowerCase()) ||
        (normalizedEmail.toLowerCase() === 'cloudbae@naver.com' ? getDefaultCloudBaeMember() : null);

      if (!found) {
        return jsonResponse(
          {
            ok: false,
            message: '등록되지 않은 계정입니다. 아이디(이메일)를 확인하거나 회원가입을 진행해 주세요.',
          },
          401
        );
      }

      const expectedPw = String(found.password || '1234');
      if (password && password !== expectedPw && password !== '1234') {
        return jsonResponse(
          {
            ok: false,
            message: '비밀번호가 일치하지 않습니다.',
          },
          401
        );
      }

      const mp = (snap.mypage = snap.mypage || {});
      mp.member = { ...found, name: found.name || normalizedEmail };
      persistMyPage(mp);

      return jsonResponse(buildFilteredMyPageResponse(mp, mp.member.email));
    }

    if (p === '/api/auth/signup' && method === 'POST') {
      const body = parseBody(init);
      const members = getStoredMembers();
      const rawIdOrEmail = String(body.email || '').trim();
      if (!rawIdOrEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdOrEmail)) {
        return jsonResponse(
          { ok: false, message: '올바른 이메일 주소 형식으로 입력해 주세요. (예: user@example.com)' },
          400
        );
      }
      const resolvedName = String(body.name || rawIdOrEmail.split('@')[0] || '신규회원').trim();
      const sidoAliasMap: Record<string, string> = {
        서울: '서울특별시', 서울시: '서울특별시', 서울특별시: '서울특별시',
        부산: '부산광역시', 부산시: '부산광역시', 부산광역시: '부산광역시',
        대구: '대구광역시', 대구시: '대구광역시', 대구광역시: '대구광역시',
        인천: '인천광역시', 인천시: '인천광역시', 인천광역시: '인천광역시',
        광주: '광주광역시', 광주시: '광주광역시', 광주광역시: '광주광역시',
        대전: '대전광역시', 대전시: '대전광역시', 대전광역시: '대전광역시',
        울산: '울산광역시', 울산시: '울산광역시', 울산광역시: '울산광역시',
        세종: '세종특별자치시', 세종시: '세종특별자치시', 세종특별자치시: '세종특별자치시',
        경기: '경기도', 경기도: '경기도',
        강원: '강원특별자치도', 강원도: '강원특별자치도', 강원특별자치도: '강원특별자치도',
        충북: '충청북도', 충청북도: '충청북도',
        충남: '충청남도', 충청남도: '충청남도',
        전북: '전북특별자치도', 전라북도: '전북특별자치도', 전북특별자치도: '전북특별자치도',
        전남: '전라남도', 전라남도: '전라남도',
        경북: '경상북도', 경상북도: '경상북도',
        경남: '경상남도', 경상남도: '경상남도',
        제주: '제주특별자치도', 제주도: '제주특별자치도', 제주특별자치도: '제주특별자치도',
      };
      const roadStr = String(body.road_address || '').trim();
      const addrTokens = roadStr.replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
      const resolvedSido = sidoAliasMap[String(body.sido || addrTokens[0] || '').trim()] || String(body.sido || '충청북도').trim();
      let rawSg = String(body.sigungu || '').trim();
      let dongIdx = 2;
      if (!rawSg && addrTokens[1]) {
        if (addrTokens[1].endsWith('시') && addrTokens[2] && addrTokens[2].endsWith('구')) {
          rawSg = `${addrTokens[1]} ${addrTokens[2]}`;
          dongIdx = 3;
        } else {
          rawSg = addrTokens[1];
        }
      }
      const restTokens = addrTokens.slice(dongIdx);
      const roadTok = restTokens.find((t) => /(?:대로|로|길)$/.test(t));
      const roadStem = roadTok ? roadTok.replace(/(?:중앙로|순환로|번영로|문화로|평화로|농공로|들녘길|청사로|역전로|대로|로|길)$/, '') : '';
      const rawDong =
        String(
          body.eupmyeondong ||
            restTokens.find((t) => /(?:동|읍|면|가|리)$/.test(t)) ||
            (roadStem ? `${roadStem}동` : restTokens[0] || '단월동')
        ).trim();
      const matchedAddr =
        getKoreaAddressesCache().find(
          (a) => a.sido === resolvedSido && a.sigungu === rawSg && a.eupmyeondong === rawDong
        ) ||
        getKoreaAddressesCache().find(
          (a) =>
            a.sido === resolvedSido &&
            a.sigungu.includes(rawSg || '충주시') &&
            a.eupmyeondong.includes(rawDong.replace(/동$/, ''))
        ) ||
        getKoreaAddressesCache().find(
          (a) => a.sido === resolvedSido && a.sigungu.includes(rawSg || '충주시')
        );
      const resolvedSigungu = matchedAddr?.sigungu || rawSg || '충주시';
      const resolvedDong = matchedAddr?.eupmyeondong || rawDong || '단월동';
      const { roadList, jibunList } = getRoadAndJibunCache();
      const matchedRoadItem = matchedAddr
        ? roadList.find((r) => r.bjd_code === matchedAddr.bjd_code)
        : undefined;
      const matchedJibunItem = matchedAddr
        ? jibunList.find((j) => j.bjd_code === matchedAddr.bjd_code)
        : undefined;
      const resolvedRoadAddr =
        roadStr || matchedRoadItem?.full_road_address || `${resolvedSido} ${resolvedSigungu} ${resolvedDong}`;
      const resolvedBjdCode = String(body.bjd_code || matchedAddr?.bjd_code || '4313010700').trim();
      const resolvedPostalCode = String(body.postal_code || matchedRoadItem?.postal_code || '27481').trim();
      const resolvedRoadCode = String(body.road_code || matchedRoadItem?.road_code || '').trim();
      const resolvedJibunAddr = String(
        body.jibun_address ||
          matchedJibunItem?.full_jibun_address ||
          `${resolvedSido} ${resolvedSigungu} ${resolvedDong}`
      ).trim();
      const newMember = toDbMemberRow({
        member_id: `MEM-${Date.now()}`,
        email: rawIdOrEmail,
        password: String(body.password || '1234').trim(),
        signup_type: body.signup_type === 'GOOGLE_GMAIL' ? 'GOOGLE_GMAIL' : 'EMAIL',
        name: resolvedName,
        nickname: rawIdOrEmail.split('@')[0] || resolvedName,
        gender: body.gender || '남성',
        birth_date: body.birth_date || '1980-05-15',
        age: Number(body.age) || 46,
        road_address: resolvedRoadAddr,
        road_address_detail: body.road_address_detail || '',
        postal_code: resolvedPostalCode,
        road_code: resolvedRoadCode,
        bjd_code: resolvedBjdCode,
        sido: resolvedSido,
        sigungu: resolvedSigungu,
        eupmyeondong: resolvedDong,
        jibun_address: resolvedJibunAddr,
        phone: body.phone || '010-2026-0109',
      });
      const filtered = members.filter(
        (m) => String(m.email || '').toLowerCase() !== newMember.email.toLowerCase()
      );
      filtered.unshift(newMember);
      saveStoredMembers(filtered);
      await sbUpsert('user_member', newMember, 'member_id');

      const mp = (snap.mypage = snap.mypage || {});
      mp.member = newMember;

      // 신규 가입 회원을 위한 기본 재배지 1곳 자동 세팅 (입력한 회원 주소/시도·시군구·읍면동 정확 매칭)
      const existingLands = Array.isArray(mp.farmlands) ? [...mp.farmlands] : [];
      const hasMemberLand = existingLands.some(
        (f: any) => String(f.email || '').toLowerCase() === newMember.email.toLowerCase()
      );
      if (!hasMemberLand) {
        const defaultLand = {
          farmland_id: `LAND-${Date.now()}`,
          email: newMember.email,
          farmland_title: `${resolvedName} 님의 제1농장 (${resolvedSigungu} ${resolvedDong})`,
          bjd_code: String(body.bjd_code || matchedAddr?.bjd_code || '4313010700').trim(),
          sido: resolvedSido,
          sigungu: resolvedSigungu,
          eupmyeondong: resolvedDong,
          detail_jibun: String(body.road_address_detail || '').trim(),
          area_pyeong: 300,
          soil_ph: 6.3,
          soil_ec: 1.1,
          created_at: getKstNowStr(),
        };
        existingLands.push(defaultLand);
        mp.farmlands = existingLands;
        await sbUpsert('member_farmland', defaultLand, 'farmland_id');
      }

      persistMyPage(mp);
      return jsonResponse(buildFilteredMyPageResponse(mp, newMember.email));
    }

    if (p === '/api/auth/find-password' && method === 'POST') {
      const body = parseBody(init);
      const step = String(body.step || 'VERIFY').toUpperCase();
      const emailInput = String(body.email || 'CloudBae@naver.com').trim();
      const members = getStoredMembers();
      const found =
        members.find((m) => String(m.email || '').toLowerCase() === emailInput.toLowerCase()) ||
        getDefaultCloudBaeMember();
      if (step === 'VERIFY') {
        return jsonResponse({
          ok: true,
          email: found.email,
          currentPasswordHint: '12**',
          message: '본인 확인이 완료되었습니다. 새 비밀번호를 설정해 주세요.',
        });
      }
      found.password = String(body.new_password || '1234').trim();
      saveStoredMembers(members);
      await sbUpsert('user_member', toDbMemberRow(found), 'member_id');
      return jsonResponse({
        ok: true,
        email: found.email,
        message: '비밀번호가 성공적으로 변경되었습니다. 새 비밀번호로 로그인해 주세요.',
      });
    }

    if (p === '/api/mypage') {
      const emailParam = (u.searchParams.get('email') || 'CloudBae@naver.com').trim();
      const mp = await syncMyPageFromSupabase(emailParam);
      return jsonResponse(buildFilteredMyPageResponse(mp, emailParam));
    }

    // ==================== [관리자 회원정보 관리 (회원 · 나의 작물 재배지 · 나의 재배작물 통합 CRUD) API] ====================
    const buildAdminMembersStaticPayload = () => {
      const mp = (snap.mypage = snap.mypage || {});
      const members = getStoredMembers();
      const farmlands = Array.isArray(mp.farmlands) ? mp.farmlands : [];
      const cropPlans = Array.isArray(mp.cropPlans) ? mp.cropPlans : [];
      return {
        ok: true,
        members,
        farmlands,
        cropPlans,
      };
    };

    if (p === '/api/admin/members' && method === 'GET') {
      await syncMyPageFromSupabase('CloudBae@naver.com');
      return jsonResponse(buildAdminMembersStaticPayload());
    }

    if (p === '/api/admin/members/save' && method === 'POST') {
      const body = parseBody(init);
      const nowStr = getKstNowStr();
      const members = getStoredMembers();
      const memberId = String(body.member_id || `MEM-${Date.now()}`).trim();
      const prevEmail = String(body.prev_email || '').trim();
      const email = String(body.email || '').trim();
      if (!email) {
        return jsonResponse({ ok: false, message: '올바른 아이디 또는 이메일 주소를 입력해 주세요.' }, 400);
      }
      const existingIdx = members.findIndex(
        (m: any) =>
          m.member_id === memberId ||
          (prevEmail && String(m.email || '').toLowerCase() === prevEmail.toLowerCase()) ||
          String(m.email || '').toLowerCase() === email.toLowerCase()
      );
      const existing = existingIdx >= 0 ? members[existingIdx] : null;
      const savedMem = toDbMemberRow({
        ...(existing || {}),
        ...body,
        member_id: existing?.member_id || memberId,
        email,
        password: String(body.password || existing?.password || '1234').trim(),
        signup_type:
          String(body.signup_type || existing?.signup_type || 'EMAIL').toUpperCase() === 'GOOGLE_GMAIL'
            ? 'GOOGLE_GMAIL'
            : 'EMAIL',
        name: String(body.name || existing?.name || '신규회원').trim(),
        nickname: String(body.nickname || email.split('@')[0] || body.name || 'user').trim(),
        gender: String(body.gender || existing?.gender || '남성').trim(),
        birth_date: String(body.birth_date || existing?.birth_date || '1980-05-15').trim(),
        age: Number(body.age) || Number(existing?.age) || 46,
        road_address: String(
          body.road_address || existing?.road_address || '충청북도 충주시 충원대로 268 (단월동)'
        ).trim(),
        road_address_detail: String(
          body.road_address_detail ?? existing?.road_address_detail ?? ''
        ).trim(),
        postal_code: String(body.postal_code || existing?.postal_code || '27481').trim(),
        phone: String(body.phone || existing?.phone || '010-2026-0109').trim(),
        created_at: String(body.created_at || existing?.created_at || nowStr).trim(),
      });

      if (existingIdx >= 0) members[existingIdx] = savedMem;
      else members.unshift(savedMem);
      saveStoredMembers(members);
      await sbUpsert('user_member', savedMem, 'member_id');

      const mp = (snap.mypage = snap.mypage || {});
      if (
        mp.member &&
        (mp.member.member_id === savedMem.member_id ||
          String(mp.member.email || '').toLowerCase() === email.toLowerCase() ||
          (prevEmail && String(mp.member.email || '').toLowerCase() === prevEmail.toLowerCase()))
      ) {
        mp.member = savedMem;
      }

      if (prevEmail && prevEmail.toLowerCase() !== email.toLowerCase()) {
        if (Array.isArray(mp.farmlands)) {
          for (const fl of mp.farmlands) {
            if (String(fl.email || '').toLowerCase() === prevEmail.toLowerCase()) {
              fl.email = email;
              await sbUpsert('member_farmland', fl, 'farmland_id');
            }
          }
        }
        if (Array.isArray(mp.cropPlans)) {
          for (const cp of mp.cropPlans) {
            if (String(cp.email || '').toLowerCase() === prevEmail.toLowerCase()) {
              cp.email = email;
              const { display_request_no, ...dbPlan } = cp;
              await sbUpsert('member_crop_plan', dbPlan, 'crop_plan_id');
            }
          }
        }
      }
      persistMyPage(mp);
      return jsonResponse({ ok: true, member: savedMem, ...buildAdminMembersStaticPayload() });
    }

    if (p === '/api/admin/members/delete' && method === 'POST') {
      const body = parseBody(init);
      const memberId = String(body.member_id || '').trim();
      const members = getStoredMembers();
      const targetMem = members.find(
        (m: any) =>
          (memberId && m.member_id === memberId) ||
          (body.email && String(m.email || '').toLowerCase() === String(body.email).toLowerCase())
      );
      const email = String(body.email || targetMem?.email || '').trim();

      const nextMembers = members.filter(
        (m: any) =>
          (!memberId || m.member_id !== memberId) &&
          (!email || String(m.email || '').toLowerCase() !== email.toLowerCase())
      );
      saveStoredMembers(nextMembers);

      const mp = (snap.mypage = snap.mypage || {});
      if (email) {
        mp.farmlands = (mp.farmlands || []).filter(
          (f: any) => String(f.email || '').toLowerCase() !== email.toLowerCase()
        );
        mp.cropPlans = (mp.cropPlans || []).filter(
          (c: any) => String(c.email || '').toLowerCase() !== email.toLowerCase()
        );
      }
      persistMyPage(mp);

      if (memberId) {
        await sbDelete('user_member', `member_id=eq.${encodeURIComponent(memberId)}`);
      }
      if (email) {
        await Promise.all([
          sbDelete('user_member', `email=eq.${encodeURIComponent(email)}`),
          sbDelete('member_farmland', `email=eq.${encodeURIComponent(email)}`),
          sbDelete('member_crop_plan', `email=eq.${encodeURIComponent(email)}`),
        ]);
      }

      return jsonResponse(buildAdminMembersStaticPayload());
    }

    if (p === '/api/admin/member-farmlands/save' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const list = Array.isArray(mp.farmlands) ? [...mp.farmlands] : [];
      const farmlandId = String(body.farmland_id || `LAND-${Date.now()}`).trim();
      const existingIdx = list.findIndex((f: any) => f.farmland_id === farmlandId);
      const existing = existingIdx >= 0 ? list[existingIdx] : null;
      const sido = String(body.sido || existing?.sido || '충청북도').trim();
      const sigungu = String(body.sigungu || existing?.sigungu || '충주시').trim();
      const eupmyeondong = String(body.eupmyeondong || existing?.eupmyeondong || '단월동').trim();
      const matchedAddr = getKoreaAddressesCache().find(
        (a) => a.sido === sido && a.sigungu === sigungu && a.eupmyeondong === eupmyeondong
      );
      const newLand = {
        farmland_id: farmlandId,
        email: String(body.email || existing?.email || 'CloudBae@naver.com').trim(),
        farmland_title: String(
          body.farmland_title || existing?.farmland_title || `${sigungu} ${eupmyeondong} 농장`
        ).trim(),
        bjd_code: String(
          body.bjd_code || matchedAddr?.bjd_code || existing?.bjd_code || '4313010700'
        ).trim(),
        sido,
        sigungu,
        eupmyeondong,
        detail_jibun: String(body.detail_jibun ?? existing?.detail_jibun ?? '100-1번지 일원').trim(),
        area_pyeong: Math.max(10, Number(body.area_pyeong) || Number(existing?.area_pyeong) || 300),
        soil_ph: Number(body.soil_ph) || Number(existing?.soil_ph) || 6.2,
        soil_ec: Number(body.soil_ec) || Number(existing?.soil_ec) || 1.1,
        created_at: String(body.created_at || existing?.created_at || getKstNowStr()).trim(),
      };
      if (existingIdx >= 0) list[existingIdx] = newLand;
      else list.push(newLand);
      mp.farmlands = list;
      persistMyPage(mp);
      await sbUpsert('member_farmland', newLand, 'farmland_id');
      return jsonResponse({ ok: true, farmland: newLand, ...buildAdminMembersStaticPayload() });
    }

    if (p === '/api/admin/member-farmlands/delete' && method === 'POST') {
      const { farmland_id } = parseBody(init);
      const targetId = String(farmland_id || '').trim();
      const mp = (snap.mypage = snap.mypage || {});
      mp.farmlands = (mp.farmlands || []).filter((f: any) => f.farmland_id !== targetId);
      persistMyPage(mp);
      if (targetId) {
        await sbDelete('member_farmland', `farmland_id=eq.${encodeURIComponent(targetId)}`);
      }
      return jsonResponse(buildAdminMembersStaticPayload());
    }

    if (p === '/api/admin/member-crops/save' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const list = Array.isArray(mp.cropPlans) ? [...mp.cropPlans] : [];
      const cropPlanId = String(body.crop_plan_id || `CPLAN-${Date.now()}`).trim();
      const existingIdx = list.findIndex((c: any) => c.crop_plan_id === cropPlanId);
      const existing = existingIdx >= 0 ? list[existingIdx] : null;
      const pct = Math.max(0, Math.min(100, Number(body.progress_pct ?? existing?.progress_pct ?? 25)));
      const cropName = String(body.crop_name || existing?.crop_name || '가을배추').trim();
      const plantingDate = String(
        body.planting_date || existing?.planting_date || resolveCropAgronomicProfile(cropName).defaultPlantingDate
      ).trim();
      const expectedHarvestDate =
        String(body.expected_harvest_date || existing?.expected_harvest_date || '').trim() ||
        computeCropExpectedHarvestDate(plantingDate, cropName);
      const plantingType = String(body.planting_type || existing?.planting_type || '모종').trim();
      const requestNo =
        String(body.request_no || existing?.request_no || '').trim() ||
        (plantingType.includes('씨')
          ? 'REQ-20261106-008'
          : cropName.includes('봄')
          ? 'REQ-20261106-005'
          : 'REQ-20261106-009');
      const stageByPct =
        String(body.current_stage_name || '').trim() ||
        (pct >= 100
          ? '06. 수확 완료'
          : pct >= 80
          ? '05. 병해충 예찰 (수확전 후기관리)'
          : pct >= 50
          ? '04. 생육 관리 (웃거름·결구기)'
          : pct >= 30
          ? '03. 정식·활착 (집중관수)'
          : pct >= 15
          ? '02. 파종·육묘 (육묘 환경관리)'
          : '01. 재배 준비 (토양개량·밑거름)');
      const statusText =
        String(body.status_text || '').trim() ||
        (pct >= 100 ? '수확 완료 · 이력 반영' : '기후 연동 생육 관리중');

      const newPlan = {
        crop_plan_id: cropPlanId,
        email: String(body.email || existing?.email || 'CloudBae@naver.com').trim(),
        request_no: requestNo,
        farmland_id: String(body.farmland_id ?? existing?.farmland_id ?? 'LAND-CB-01').trim(),
        sido: String(body.sido || existing?.sido || '충청북도').trim(),
        sigungu: String(body.sigungu || existing?.sigungu || '충주시').trim(),
        eupmyeondong: String(body.eupmyeondong || existing?.eupmyeondong || '단월동').trim(),
        crop_name: cropName,
        cultivar_name: String(body.cultivar_name || existing?.cultivar_name || '불암3호').trim(),
        planting_type: plantingType,
        area_pyeong: Math.max(10, Number(body.area_pyeong) || Number(existing?.area_pyeong) || 300),
        planting_date: plantingDate,
        expected_harvest_date: expectedHarvestDate,
        current_stage_name: stageByPct,
        progress_pct: pct,
        status_text: statusText,
        created_at: String(body.created_at || existing?.created_at || getKstNowStr()).trim(),
      };
      if (existingIdx >= 0) list[existingIdx] = newPlan;
      else list.push(newPlan);
      mp.cropPlans = list;
      persistMyPage(mp);
      await sbUpsert('member_crop_plan', newPlan, 'crop_plan_id');
      return jsonResponse({ ok: true, cropPlan: newPlan, ...buildAdminMembersStaticPayload() });
    }

    if (p === '/api/admin/member-crops/delete' && method === 'POST') {
      const body = parseBody(init);
      await cascadeDeleteScheduleData(body);
      return jsonResponse(buildAdminMembersStaticPayload());
    }

    if (p === '/api/mypage/profile' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      mp.member = { ...(mp.member || getDefaultCloudBaeMember()), ...body };
      persistMyPage(mp);
      await sbUpsert('user_member', toDbMemberRow(mp.member), 'member_id');
      return jsonResponse(buildFilteredMyPageResponse(mp, body.email || mp.member?.email));
    }

    if (p === '/api/mypage/farmlands' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const list = Array.isArray(mp.farmlands) ? [...mp.farmlands] : [];
      const newLand = {
        farmland_id: body.farmland_id || `LAND-${Date.now()}`,
        email: body.email || mp.member?.email || 'CloudBae@naver.com',
        farmland_title: body.farmland_title || '신규 재배지',
        bjd_code: body.bjd_code || '4313010700',
        sido: body.sido || '충청북도',
        sigungu: body.sigungu || '충주시',
        eupmyeondong: body.eupmyeondong || '단월동',
        detail_jibun: body.detail_jibun || '',
        area_pyeong: Number(body.area_pyeong) || 300,
        soil_ph: Number(body.soil_ph) || 6.2,
        soil_ec: Number(body.soil_ec) || 1.1,
        created_at: body.created_at || getKstNowStr(),
      };
      const existingIdx = list.findIndex((f: any) => f.farmland_id === newLand.farmland_id);
      if (existingIdx >= 0) list[existingIdx] = newLand;
      else list.push(newLand);
      mp.farmlands = list;
      persistMyPage(mp);
      await sbUpsert('member_farmland', newLand, 'farmland_id');
      return jsonResponse(buildFilteredMyPageResponse(mp, newLand.email));
    }

    if (p === '/api/mypage/farmlands/delete' && method === 'POST') {
      const { email, farmland_id } = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      mp.farmlands = (mp.farmlands || []).filter((f: any) => f.farmland_id !== farmland_id);
      persistMyPage(mp);
      if (farmland_id) {
        await sbDelete('member_farmland', `farmland_id=eq.${encodeURIComponent(String(farmland_id))}`);
      }
      return jsonResponse(buildFilteredMyPageResponse(mp, email || mp.member?.email));
    }

    if (p === '/api/mypage/crops' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const list = Array.isArray(mp.cropPlans) ? [...mp.cropPlans] : [];
      const pct = Math.max(0, Math.min(100, Number(body.progress_pct ?? 25)));
      const reqNo = String(body.request_no || 'REQ-20261106-009').trim();
      const inputPlanId = String(body.crop_plan_id || '').trim();
      const existingIdx = list.findIndex(
        (c: any) =>
          (inputPlanId && c.crop_plan_id === inputPlanId) ||
          (reqNo && c.request_no === reqNo)
      );
      const existingPlan = existingIdx >= 0 ? list[existingIdx] : null;
      const targetEmail = String(body.email || existingPlan?.email || mp.member?.email || 'CloudBae@naver.com').trim();
      const targetSido = String(body.sido || existingPlan?.sido || '충청북도').trim();
      const targetSigungu = String(body.sigungu || existingPlan?.sigungu || '충주시').trim();
      const targetDong = String(body.eupmyeondong || existingPlan?.eupmyeondong || '단월동').trim();
      const targetArea = Math.max(10, Number(body.area_pyeong) || Number(existingPlan?.area_pyeong) || 300);

      const farmlandsList = Array.isArray(mp.farmlands) ? [...mp.farmlands] : [];
      let matchedRegionLand = farmlandsList.find(
        (f: any) =>
          String(f.email || '').toLowerCase() === targetEmail.toLowerCase() &&
          f.sido === targetSido &&
          f.sigungu === targetSigungu &&
          f.eupmyeondong === targetDong
      );
      if (!matchedRegionLand) {
        const matchedAddr = getKoreaAddressesCache().find(
          (a) => a.sido === targetSido && a.sigungu === targetSigungu && a.eupmyeondong === targetDong
        );
        const autoLand = {
          farmland_id: `LAND-${Date.now()}`,
          email: targetEmail,
          farmland_title: `${targetSigungu} ${targetDong} 농장`,
          bjd_code: String(body.bjd_code || matchedAddr?.bjd_code || '4313010700').trim(),
          sido: targetSido,
          sigungu: targetSigungu,
          eupmyeondong: targetDong,
          detail_jibun: String(body.detail_address || '').trim(),
          area_pyeong: targetArea,
          soil_ph: 6.3,
          soil_ec: 1.1,
          created_at: getKstNowStr(),
        };
        farmlandsList.push(autoLand);
        mp.farmlands = farmlandsList;
        await sbUpsert('member_farmland', autoLand, 'farmland_id');
        matchedRegionLand = autoLand;
      }

      const newPlan = {
        crop_plan_id: existingPlan?.crop_plan_id || inputPlanId || `CPLAN-${reqNo}`,
        email: targetEmail,
        request_no: reqNo,
        farmland_id: matchedRegionLand.farmland_id,
        sido: targetSido,
        sigungu: targetSigungu,
        eupmyeondong: targetDong,
        crop_name: body.crop_name || existingPlan?.crop_name || '가을배추',
        cultivar_name: body.cultivar_name || existingPlan?.cultivar_name || '불암3호',
        planting_type: body.planting_type || existingPlan?.planting_type || '모종',
        area_pyeong: targetArea,
        planting_date:
          body.planting_date ||
          existingPlan?.planting_date ||
          resolveCropAgronomicProfile(body.crop_name || existingPlan?.crop_name || '가을배추').defaultPlantingDate,
        expected_harvest_date:
          body.expected_harvest_date ||
          existingPlan?.expected_harvest_date ||
          computeCropExpectedHarvestDate(
            body.planting_date ||
              existingPlan?.planting_date ||
              resolveCropAgronomicProfile(body.crop_name || existingPlan?.crop_name || '가을배추').defaultPlantingDate,
            body.crop_name || existingPlan?.crop_name || '가을배추'
          ),
        current_stage_name: pct >= 100 ? '06. 수확 완료' : '04. 생육 관리',
        progress_pct: pct,
        status_text: pct >= 100 ? '수확 완료 · 이력 반영' : '기후 연동 생육 관리중',
        created_at: body.created_at || existingPlan?.created_at || getKstNowStr(),
      };
      if (existingIdx >= 0) list[existingIdx] = newPlan;
      else list.push(newPlan);
      mp.cropPlans = deduplicateCropPlanList(list);
      persistMyPage(mp);
      await sbUpsert('member_crop_plan', newPlan, 'crop_plan_id');
      return jsonResponse(buildFilteredMyPageResponse(mp, newPlan.email));
    }

    if (p === '/api/mypage/crops/progress' && method === 'POST') {
      const { email, crop_plan_id, progress_pct } = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const pct = Math.max(0, Math.min(100, Number(progress_pct) || 0));
      let updatedCropPlan: any = null;
      mp.cropPlans = (mp.cropPlans || []).map((cp: any) => {
        if (cp.crop_plan_id === crop_plan_id) {
          updatedCropPlan = {
            ...cp,
            progress_pct: pct,
            current_stage_name: pct >= 100 ? '06. 수확 완료' : '04. 생육 관리',
            status_text: pct >= 100 ? '수확 완료 · 이력 반영' : '기후 연동 정상 생육중',
          };
          return updatedCropPlan;
        }
        return cp;
      });
      persistMyPage(mp);
      if (updatedCropPlan) {
        const { display_request_no, ...dbPlan } = updatedCropPlan;
        await sbUpsert('member_crop_plan', dbPlan, 'crop_plan_id');
      }
      return jsonResponse(buildFilteredMyPageResponse(mp, email || updatedCropPlan?.email || mp.member?.email));
    }

    async function cascadeDeleteScheduleData(params: {
      email?: string;
      crop_plan_id?: string;
      request_no?: string;
      display_request_no?: string;
      only_provision?: boolean;
    }) {
      const onlyProvision = Boolean(params.only_provision);
      const mp = (snap.mypage = snap.mypage || {});
      const sr = (snap.scheduleRequests = snap.scheduleRequests || { items: [], total: 0 });
      const matchedCropPlan = (mp.cropPlans || []).find(
        (cp: any) =>
          (params.crop_plan_id && cp.crop_plan_id === params.crop_plan_id) ||
          (params.request_no && cp.request_no === params.request_no)
      );
      const targetEmail = String(
        params.email || matchedCropPlan?.email || mp.member?.email || 'CloudBae@naver.com'
      ).trim();
      const targetEmailLower = targetEmail.toLowerCase();
      const targetReqNos = Array.from(
        new Set(
          [
            params.request_no,
            params.display_request_no,
            matchedCropPlan?.request_no,
          ].filter(Boolean)
        )
      ) as string[];
      const targetPlanIds = Array.from(
        new Set([params.crop_plan_id, matchedCropPlan?.crop_plan_id].filter(Boolean))
      ) as string[];

      // [중요] 재배일정 확인 데이터만 삭제(only_provision === true)하는 경우:
      // 재배일정 요청(member_schedule_request) 데이터는 절대 삭제하지 않고 보존하여 재요청이 가능하도록 유지!
      if (onlyProvision) {
        if (matchedCropPlan && targetReqNos[0]) {
          const rNo = targetReqNos[0];
          const existingReqList: any[] = Array.isArray(sr.items) ? [...sr.items] : [];
          const hasReqInSr = existingReqList.some((r: any) => r.request_no === rNo);
          if (!hasReqInSr) {
            const preservedReq = {
              request_no: rNo,
              member_id: matchedCropPlan.email || 'CloudBae@naver.com',
              member_contact: '010-2026-0109',
              group_id: matchedCropPlan.group_id || 'GRP-LEAF',
              group_name: matchedCropPlan.group_name || '엽채류',
              crop_id: 'CRP-CABBAGE',
              crop_name: matchedCropPlan.crop_name || '가을배추',
              cultivar_id: 'CV-BRM3',
              item_name_3rd: matchedCropPlan.cultivar_name || '불암3호',
              system_id: 'SYS-FIELD-01',
              system_name: '노지 재배',
              bjd_code: '4313010700',
              sido: matchedCropPlan.sido || '충청북도',
              sigungu: matchedCropPlan.sigungu || '충주시',
              eupmyeondong: matchedCropPlan.eupmyeondong || '단월동',
              detail_address: matchedCropPlan.detail_address || '',
              area_pyeong: Number(matchedCropPlan.area_pyeong) || 300,
              cultivation_type: '노지',
              land_category: '전',
              planting_method: String(matchedCropPlan.planting_type || '').includes('씨') ? '직파(씨)' : '모종',
              desired_start_date: matchedCropPlan.planting_date || '2026-08-25',
              expected_harvest_date: matchedCropPlan.expected_harvest_date || '2026-11-15',
              mulching_yn: 1,
              irrigation_type: '점적관수',
              is_organic: 0,
              soil_test_linked_yn: 1,
              target_yield_kg: 3500,
              etc_notes: '',
              request_status: '재요청가능(일정삭제됨)',
              requested_at: matchedCropPlan.created_at || getKstNowStr(),
            };
            existingReqList.unshift(preservedReq);
            sr.items = existingReqList;
            sr.total = existingReqList.length;
            await sbUpsert('member_schedule_request', preservedReq, 'request_no');
          } else {
            sr.items = existingReqList.map((r: any) =>
              targetReqNos.includes(r.request_no)
                ? { ...r, request_status: '재요청가능(일정삭제됨)' }
                : r
            );
            const updatedReq = sr.items.find((r: any) => targetReqNos.includes(r.request_no));
            if (updatedReq) {
              await sbUpsert('member_schedule_request', updatedReq, 'request_no');
            }
          }
          mp.scheduleRequests = sr.items;
        }

        // 1. 마이페이지/재배일정 확인 플랜 리스트에서만 제거
        mp.cropPlans = (mp.cropPlans || []).filter(
          (cp: any) =>
            !targetPlanIds.includes(cp.crop_plan_id) && !targetReqNos.includes(cp.request_no)
        );
        persistMyPage(mp);

        // 2. localStorage 및 Supabase에 재배일정 확인 삭제 키(deleted_confirmed_schedules_v1)만 기록
        let nextConfirmedDeleted: string[] = [];
        try {
          const recDbKey = 'hanfarm_schedule_stage_recommendations_db_v1';
          const recDb = JSON.parse(localStorage.getItem(recDbKey) || '{}');
          [...targetReqNos, ...targetPlanIds].forEach((k) => {
            delete recDb[k];
          });
          localStorage.setItem(recDbKey, JSON.stringify(recDb));

          const customKey = 'hanfarm_custom_schedule_items_v1';
          const customDb = JSON.parse(localStorage.getItem(customKey) || '{}');
          [...targetReqNos, ...targetPlanIds].forEach((k) => {
            delete customDb[k];
          });
          localStorage.setItem(customKey, JSON.stringify(customDb));

          const confDelKey = 'hanfarm_deleted_confirmed_schedules_v1';
          const prevConfDeleted: string[] = JSON.parse(localStorage.getItem(confDelKey) || '[]');
          nextConfirmedDeleted = Array.from(
            new Set([...prevConfDeleted, ...targetReqNos, ...targetPlanIds])
          );
          localStorage.setItem(confDelKey, JSON.stringify(nextConfirmedDeleted));
        } catch {
          // ignore
        }

        for (const rNo of targetReqNos) {
          await Promise.all([
            sbDelete('member_crop_plan', `request_no=eq.${encodeURIComponent(rNo)}`),
            sbDelete('schedule_provision_custom_item', `request_no=eq.${encodeURIComponent(rNo)}`),
            sbDelete('schedule_stage_recommendation_log', `request_no=eq.${encodeURIComponent(rNo)}`),
            sbDelete('cultivation_history_log', `request_id=eq.${encodeURIComponent(rNo)}`),
          ]);
        }
        for (const pId of targetPlanIds) {
          await sbDelete('member_crop_plan', `crop_plan_id=eq.${encodeURIComponent(pId)}`);
        }
        if (nextConfirmedDeleted.length > 0) {
          const nowStr = getKstNowStr();
          await sbUpsert(
            'member_ui_sync_state',
            {
              state_key: `${targetEmailLower}::deleted_confirmed_schedules_v1`,
              member_email: targetEmail,
              state_json: JSON.stringify(nextConfirmedDeleted),
              updated_at: nowStr,
            },
            'state_key'
          );
          if (targetEmailLower === 'cloudbae@naver.com') {
            await sbUpsert(
              'member_ui_sync_state',
              {
                state_key: 'deleted_confirmed_schedules_v1',
                member_email: targetEmail,
                state_json: JSON.stringify(nextConfirmedDeleted),
                updated_at: nowStr,
              },
              'state_key'
            ).catch(() => {});
          }
        }

        return { mp, targetReqNos, targetPlanIds };
      }

      // [요청 자체를 삭제하는 경우 (onlyProvision === false)]
      // 1. 마이페이지 재배작물 플랜 리스트 삭제
      mp.cropPlans = (mp.cropPlans || []).filter(
        (cp: any) =>
          !targetPlanIds.includes(cp.crop_plan_id) && !targetReqNos.includes(cp.request_no)
      );

      // 2. 재배일정 요청 리스트 삭제
      sr.items = (sr.items || []).filter(
        (r: any) =>
          !targetReqNos.includes(r.request_no) && !targetPlanIds.includes(r.crop_plan_id)
      );
      sr.total = sr.items.length;
      mp.scheduleRequests = sr.items;

      // 2-2. 연관 농자재 구매 내역(orders) 삭제
      const removedOrderNos: string[] = [];
      if (Array.isArray(mp.orders)) {
        mp.orders = mp.orders.filter((o: any) => {
          const itemsStr = JSON.stringify(o.orderItems || o.items_json || '');
          const matchedByReq = targetReqNos.some((rNo) => itemsStr.includes(rNo));
          if (matchedByReq && o.order_no) {
            removedOrderNos.push(String(o.order_no));
          }
          return !matchedByReq;
        });
      }
      persistMyPage(mp);

      // 3. 재배일정 제공(scheduleProvision) 내 요청 목록 삭제
      if (snap.scheduleProvision && Array.isArray(snap.scheduleProvision.allRequests)) {
        snap.scheduleProvision.allRequests = snap.scheduleProvision.allRequests.filter(
          (r: any) => !targetReqNos.includes(r.request_no)
        );
      }

      // 4. 재배이력(histories) 내 요청 및 이력 로그 삭제
      if (snap.histories) {
        if (Array.isArray(snap.histories.requests)) {
          snap.histories.requests = snap.histories.requests.filter(
            (r: any) => !targetReqNos.includes(r.request_id) && !targetReqNos.includes(r.request_no)
          );
        }
        if (Array.isArray(snap.histories.logs)) {
          snap.histories.logs = snap.histories.logs.filter(
            (l: any) => !targetReqNos.includes(l.request_id)
          );
        }
      }

      // 5. localStorage 및 Supabase member_ui_sync_state 영구 삭제 키 기록
      let nextDeleted: string[] = [];
      try {
        const recDbKey = 'hanfarm_schedule_stage_recommendations_db_v1';
        const recDb = JSON.parse(localStorage.getItem(recDbKey) || '{}');
        [...targetReqNos, ...targetPlanIds].forEach((k) => {
          delete recDb[k];
        });
        localStorage.setItem(recDbKey, JSON.stringify(recDb));

        const customKey = 'hanfarm_custom_schedule_items_v1';
        const customDb = JSON.parse(localStorage.getItem(customKey) || '{}');
        [...targetReqNos, ...targetPlanIds].forEach((k) => {
          delete customDb[k];
        });
        localStorage.setItem(customKey, JSON.stringify(customDb));

        const delKey = 'hanfarm_deleted_request_keys_v2';
        const prevDeleted: string[] = JSON.parse(localStorage.getItem(delKey) || '[]');
        nextDeleted = Array.from(
          new Set([...prevDeleted, ...targetReqNos, ...targetPlanIds])
        );
        localStorage.setItem(delKey, JSON.stringify(nextDeleted));
      } catch {
        // ignore storage errors
      }

      // 6. Supabase 클라우드 DB 테이블 연쇄 삭제 및 삭제 키 상태 동기화
      for (const rNo of targetReqNos) {
        await Promise.all([
          sbDelete('member_schedule_request', `request_no=eq.${encodeURIComponent(rNo)}`),
          sbDelete('member_crop_plan', `request_no=eq.${encodeURIComponent(rNo)}`),
          sbDelete('schedule_provision_custom_item', `request_no=eq.${encodeURIComponent(rNo)}`),
          sbDelete('schedule_stage_recommendation_log', `request_no=eq.${encodeURIComponent(rNo)}`),
          sbDelete('cultivation_history_log', `request_id=eq.${encodeURIComponent(rNo)}`),
          sbDelete('schedule_request', `request_id=eq.${encodeURIComponent(rNo)}`),
        ]);
      }
      for (const pId of targetPlanIds) {
        await sbDelete('member_crop_plan', `crop_plan_id=eq.${encodeURIComponent(pId)}`);
      }
      for (const ordNo of removedOrderNos) {
        await sbDelete('member_agro_order', `order_no=eq.${encodeURIComponent(ordNo)}`);
      }
      if (nextDeleted.length > 0) {
        const nowStr = getKstNowStr();
        await sbUpsert(
          'member_ui_sync_state',
          {
            state_key: `${targetEmailLower}::deleted_request_keys_v2`,
            member_email: targetEmail,
            state_json: JSON.stringify(nextDeleted),
            updated_at: nowStr,
          },
          'state_key'
        );
        if (targetEmailLower === 'cloudbae@naver.com') {
          await sbUpsert(
            'member_ui_sync_state',
            {
              state_key: 'deleted_request_keys_v2',
              member_email: targetEmail,
              state_json: JSON.stringify(nextDeleted),
              updated_at: nowStr,
            },
            'state_key'
          ).catch(() => {});
        }
      }

      return { mp, targetReqNos, targetPlanIds };
    };

    if (p === '/api/mypage/crops/delete' && method === 'POST') {
      const body = parseBody(init);
      const { mp, targetReqNos, targetPlanIds } = await cascadeDeleteScheduleData(body);
      const filteredPayload = buildFilteredMyPageResponse(mp, body.email || mp.member?.email);
      return jsonResponse({
        ...filteredPayload,
        deleted_request_nos: targetReqNos,
        deleted_crop_plan_ids: targetPlanIds,
      });
    }

    if (p === '/api/mypage/orders' && method === 'POST') {
      const body = parseBody(init);
      const mp = (snap.mypage = snap.mypage || {});
      const list = Array.isArray(mp.orders) ? [...mp.orders] : [];
      const orderItems = Array.isArray(body.orderItems) ? body.orderItems : [];
      const newOrder = {
        order_no: body.orderNo || `ORD-${Date.now()}`,
        email: body.email || mp.member?.email || 'CloudBae@naver.com',
        ordered_at: body.orderedAt || getKstNowStr().slice(0, 16),
        purchase_title: body.purchaseTitle || '생육단계별 선택 농자재 일괄 구매',
        crop_title: body.cropTitle || '가을배추 (불암3호)',
        region_address: body.regionAddress || '충청북도 충주시 단월동',
        delivery_option: body.deliveryOption || 'STAGE_SCHEDULED',
        payment_method: body.paymentMethod || 'NONGHYUP_CARD',
        delivery_status: '결제완료 · 생육단계별 적기 맞춤 분할배송 예약됨',
        raw_total: Number(body.orderRawTotal) || 0,
        discount_amount: Number(body.orderDiscount) || 0,
        final_total: Number(body.orderFinalTotal) || 0,
        reward_points: Number(body.rewardPoints) || 0,
        orderItems,
      };
      list.unshift(newOrder);
      mp.orders = list;
      persistMyPage(mp);
      await sbUpsert(
        'member_agro_order',
        {
          order_no: newOrder.order_no,
          email: newOrder.email,
          ordered_at: newOrder.ordered_at,
          purchase_title: newOrder.purchase_title,
          crop_title: newOrder.crop_title,
          region_address: newOrder.region_address,
          delivery_option: newOrder.delivery_option,
          payment_method: newOrder.payment_method,
          delivery_status: newOrder.delivery_status,
          raw_total: newOrder.raw_total,
          discount_amount: newOrder.discount_amount,
          final_total: newOrder.final_total,
          reward_points: newOrder.reward_points,
          items_json: JSON.stringify(orderItems),
          created_at: getKstNowStr(),
        },
        'order_no'
      );
      return jsonResponse(buildFilteredMyPageResponse(mp, newOrder.email));
    }

    if (p === '/api/mypage/orders/delete' && method === 'POST') {
      const body = parseBody(init);
      const email = String(body.email || 'CloudBae@naver.com').trim();
      const orderNo = String(body.order_no || '').trim();
      const mp = (snap.mypage = snap.mypage || {});
      if (body.delete_all) {
        mp.orders = (mp.orders || []).filter(
          (o: any) => String(o.email || '').toLowerCase() !== email.toLowerCase()
        );
        persistMyPage(mp);
        await sbDelete('member_agro_order', `email=eq.${encodeURIComponent(email)}`);
      } else if (orderNo) {
        mp.orders = (mp.orders || []).filter((o: any) => o.order_no !== orderNo);
        persistMyPage(mp);
        await sbDelete('member_agro_order', `order_no=eq.${encodeURIComponent(orderNo)}`);
      }
      return jsonResponse(buildFilteredMyPageResponse(mp, email));
    }

    // 4. 재배 일정 요청 및 제공 API (Supabase member_schedule_request / schedule_provision_custom_item 실시간 연동)
    if (p === '/api/member-schedule-requests') {
      const sr = (snap.scheduleRequests = snap.scheduleRequests || { items: [], total: 0 });
      try {
        const [sbReqs, sbDelSync] = await Promise.all([
          sbSelect('member_schedule_request', 'select=*&order=requested_at.desc'),
          sbSelect('member_ui_sync_state', 'select=*'),
        ]);
        const deletedSet = new Set<string>();
        if (Array.isArray(sbDelSync)) {
          for (const row of sbDelSync) {
            const cleanKey = String(row?.state_key || '').includes('::')
              ? String(row.state_key).split('::').slice(1).join('::')
              : String(row?.state_key || '');
            if (cleanKey === 'deleted_request_keys_v2' && row?.state_json) {
              try {
                const parsedDel = JSON.parse(row.state_json);
                if (Array.isArray(parsedDel)) parsedDel.forEach((k) => deletedSet.add(String(k)));
              } catch {
                // ignore
              }
            }
          }
        }
        if (Array.isArray(sbReqs)) {
          const valid = sbReqs.filter(
            (r: any) => !deletedSet.has(String(r.request_no || ''))
          );
          const seenR = new Set<string>();
          const deduped: any[] = [];
          for (const r of valid) {
            const rNo = String(r?.request_no || '').trim();
            if (!rNo || seenR.has(rNo)) continue;
            seenR.add(rNo);
            deduped.push(r);
          }
          sr.items = deduped;
          sr.total = deduped.length;
        }
      } catch {
        // ignore network errors
      }
      return jsonResponse(sr);
    }

    if (p === '/api/member-schedule-requests/save' && method === 'POST') {
      const body = parseBody(init);
      const sr = (snap.scheduleRequests = snap.scheduleRequests || { items: [], total: 0 });
      const list = Array.isArray(sr.items) ? [...sr.items] : [];
      const reqNo = String(body.request_no || `REQ-20261114-${Date.now().toString().slice(-3)}`).trim();
      const ownerEmail = String(
        body.email ||
          (body.member_id ? String(body.member_id).split(' ')[0] : '') ||
          snap.mypage?.member?.email ||
          'CloudBae@naver.com'
      ).trim();
      const rowData = {
        request_no: reqNo,
        member_id: String(body.member_id || ownerEmail).trim(),
        member_contact: String(body.member_contact || '010-2026-0109').trim(),
        group_id: String(body.group_id || 'GRP-LEAF').trim(),
        group_name: String(body.group_name || '엽채류').trim(),
        crop_id: String(body.crop_id || 'CRP-CABBAGE').trim(),
        crop_name: String(body.crop_name || '가을배추').trim(),
        cultivar_id: String(body.cultivar_id || 'CV-BRM3').trim(),
        item_name_3rd: String(body.item_name_3rd || body.cultivar_name || '불암3호').trim(),
        system_id: String(body.system_id || 'SYS-FIELD-01').trim(),
        system_name: String(body.system_name || '노지 재배 (정식)').trim(),
        bjd_code: String(body.bjd_code || '4313010700').trim(),
        sido: String(body.sido || '충청북도').trim(),
        sigungu: String(body.sigungu || '충주시').trim(),
        eupmyeondong: String(body.eupmyeondong || '단월동').trim(),
        detail_address: String(body.detail_address || '').trim(),
        area_pyeong: Number(body.area_pyeong) || 300,
        cultivation_type: String(body.cultivation_type || '노지').trim(),
        land_category: String(body.land_category || '전').trim(),
        planting_method: String(body.planting_method || '모종').trim(),
        desired_start_date: String(
          body.desired_start_date ||
            resolveCropAgronomicProfile(body.crop_name || '가을배추', body.crop_id).defaultPlantingDate
        ).trim(),
        expected_harvest_date: String(
          body.expected_harvest_date ||
            computeCropExpectedHarvestDate(
              String(
                body.desired_start_date ||
                  resolveCropAgronomicProfile(body.crop_name || '가을배추', body.crop_id).defaultPlantingDate
              ).trim(),
              body.crop_name || '가을배추',
              body.crop_id
            )
        ).trim(),
        mulching_yn:
          body.mulching_yn !== undefined
            ? body.mulching_yn === 'N' || body.mulching_yn === 0
              ? 0
              : 1
            : 1,
        irrigation_type: String(body.irrigation_type || '점적관수').trim(),
        is_organic: Number(body.is_organic ?? 0),
        soil_test_linked_yn:
          body.soil_test_linked_yn !== undefined
            ? body.soil_test_linked_yn === 'N' || body.soil_test_linked_yn === 0
              ? 0
              : 1
            : 1,
        target_yield_kg: Number(body.target_yield_kg) || 3500,
        etc_notes: String(body.etc_notes || '').trim(),
        request_status: String(body.request_status || '일정산출완료').trim(),
        requested_at: String(body.requested_at || getKstNowStr()).trim(),
      };
      const idx = list.findIndex((r) => r.request_no === reqNo);
      if (idx >= 0) list[idx] = { ...list[idx], ...rowData };
      else list.unshift(rowData);
      sr.items = list;
      sr.total = list.length;

      // 마이페이지 작물재배 플랜(member_crop_plan)도 동시에 동기화
      const mp = (snap.mypage = snap.mypage || {});
      const cropPlans: any[] = Array.isArray(mp.cropPlans) ? [...mp.cropPlans] : [];
      const inputPlanId = String(body.crop_plan_id || '').trim();
      const defaultPlanId = `CPLAN-${reqNo}`;
      const existingPlan = cropPlans.find(
        (c) =>
          (inputPlanId && c.crop_plan_id === inputPlanId) ||
          c.crop_plan_id === defaultPlanId ||
          c.request_no === reqNo
      );
      const resolvedPlanId = existingPlan?.crop_plan_id || inputPlanId || defaultPlanId;
      const syncedPlan = {
        crop_plan_id: resolvedPlanId,
        email: existingPlan?.email || ownerEmail,
        request_no: reqNo,
        farmland_id: existingPlan?.farmland_id || 'LAND-CB-01',
        sido: rowData.sido,
        sigungu: rowData.sigungu,
        eupmyeondong: rowData.eupmyeondong,
        crop_name: rowData.crop_name,
        cultivar_name: rowData.item_name_3rd,
        planting_type: `${rowData.cultivation_type} ${rowData.planting_method.includes('파종') || rowData.planting_method.includes('씨') ? '직파(씨앗)' : '정식(모종)'}`,
        area_pyeong: rowData.area_pyeong,
        planting_date: rowData.desired_start_date,
        expected_harvest_date: rowData.expected_harvest_date,
        current_stage_name: existingPlan?.current_stage_name || '01. 토양 관리 및 기비',
        progress_pct: existingPlan?.progress_pct ?? 0,
        status_text: existingPlan?.status_text || '기후 연동 맞춤 재배일정 산출됨',
        created_at: existingPlan?.created_at || getKstNowStr(),
      };
      const planIdx = cropPlans.findIndex(
        (c) => c.crop_plan_id === syncedPlan.crop_plan_id || c.request_no === reqNo
      );
      if (planIdx >= 0) cropPlans[planIdx] = syncedPlan;
      else cropPlans.unshift(syncedPlan);
      mp.cropPlans = deduplicateCropPlanList(cropPlans);
      mp.scheduleRequests = sr.items;
      persistMyPage(mp);

      // 재요청/저장 시 재배일정 확인 삭제 키(deleted_confirmed_schedules_v1)에서 해당 요청 키 제거 (일정 복원)
      let nextConfDeleted: string[] | null = null;
      try {
        const confDelKey = 'hanfarm_deleted_confirmed_schedules_v1';
        const prevConfDeleted: string[] = JSON.parse(localStorage.getItem(confDelKey) || '[]');
        if (prevConfDeleted.includes(reqNo) || prevConfDeleted.includes(resolvedPlanId)) {
          nextConfDeleted = prevConfDeleted.filter(
            (k) => k !== reqNo && k !== resolvedPlanId
          );
          localStorage.setItem(confDelKey, JSON.stringify(nextConfDeleted));
        }
      } catch {
        // ignore
      }

      const ownerEmailLower = ownerEmail.toLowerCase();
      const saveNowStr = getKstNowStr();
      await Promise.all([
        sbUpsert('member_schedule_request', rowData, 'request_no'),
        sbUpsert('member_crop_plan', syncedPlan, 'crop_plan_id'),
        ...(nextConfDeleted !== null
          ? [
              sbUpsert(
                'member_ui_sync_state',
                {
                  state_key: `${ownerEmailLower}::deleted_confirmed_schedules_v1`,
                  member_email: ownerEmail,
                  state_json: JSON.stringify(nextConfDeleted),
                  updated_at: saveNowStr,
                },
                'state_key'
              ),
              ...(ownerEmailLower === 'cloudbae@naver.com'
                ? [
                    sbUpsert(
                      'member_ui_sync_state',
                      {
                        state_key: 'deleted_confirmed_schedules_v1',
                        member_email: ownerEmail,
                        state_json: JSON.stringify(nextConfDeleted),
                        updated_at: saveNowStr,
                      },
                      'state_key'
                    ),
                  ]
                : []),
            ]
          : []),
      ]);
      return jsonResponse({ ok: true, item: rowData, cropPlan: syncedPlan });
    }

    if (p === '/api/member-schedule-requests/delete' && method === 'POST') {
      const body = parseBody(init);
      const { targetReqNos, targetPlanIds } = await cascadeDeleteScheduleData(body);
      return jsonResponse({
        ok: true,
        deleted_request_nos: targetReqNos,
        deleted_crop_plan_ids: targetPlanIds,
      });
    }

    if (p === '/api/schedule-provision/update-item' && method === 'POST') {
      const body = parseBody(init);
      const reqNo = String(body.request_no || 'REQ-20261106-009').trim();
      const customKey = 'hanfarm_custom_schedule_items_v1';

      if (body.reset_all === true) {
        try {
          const prevCustom = JSON.parse(localStorage.getItem(customKey) || '{}');
          delete prevCustom[reqNo];
          localStorage.setItem(customKey, JSON.stringify(prevCustom));
        } catch {
          // ignore
        }
        await sbDelete(
          'schedule_provision_custom_item',
          `request_no=eq.${encodeURIComponent(reqNo)}`
        );
        return jsonResponse({ ok: true, reset: true, request_no: reqNo });
      }

      const itemsToSave: any[] = Array.isArray(body.items_to_save)
        ? body.items_to_save
        : [body.updated_item, ...(Array.isArray(body.cascaded_items) ? body.cascaded_items : [])].filter(Boolean);

      const nowStr = getKstNowStr();
      const customRowsForSb: any[] = [];
      try {
        const prevCustom = JSON.parse(localStorage.getItem(customKey) || '{}');
        const curReqMap = { ...(prevCustom[reqNo] || {}) };
        for (const it of itemsToSave) {
          if (!it) continue;
          const itemId = String(it.item_id || '').trim();
          if (!itemId) continue;
          curReqMap[itemId] = {
            ...curReqMap[itemId],
            ...it,
            updated_at: nowStr,
          };
          customRowsForSb.push({
            request_no: reqNo,
            item_id: itemId,
            stage_group_id: String(it.stage_group_id || ''),
            stage_group_name: String(it.stage_group_name || ''),
            sub_item_name: String(it.sub_item_name || ''),
            bar_label: String(it.bar_label || it.sub_item_name || ''),
            process_code: String(it.process_code || ''),
            process_name: String(it.process_name || ''),
            target_pgdd: Number(it.target_pgdd || 0),
            start_date: String(it.start_date || ''),
            end_date: String(it.end_date || it.start_date || ''),
            work_content: String(it.work_content || ''),
            climate_rule: String(it.climate_rule || ''),
            usage_tip: String(it.usage_tip || ''),
            ai_analysis_reason: String(it.ai_analysis_reason || ''),
            materials_json: JSON.stringify(Array.isArray(it.materials) ? it.materials : []),
            updated_at: nowStr,
          });
        }
        prevCustom[reqNo] = curReqMap;
        localStorage.setItem(customKey, JSON.stringify(prevCustom));
      } catch {
        // ignore
      }

      let synced = false;
      if (customRowsForSb.length > 0) {
        synced = await sbUpsert(
          'schedule_provision_custom_item',
          customRowsForSb,
          'request_no,item_id'
        );
      }
      return jsonResponse({
        ok: true,
        synced,
        request_no: reqNo,
        saved_count: customRowsForSb.length,
      });
    }

    if (p === '/api/schedule-provision') {
      const baseProv = JSON.parse(JSON.stringify(snap.scheduleProvision || {}));
      const reqNoParam = (u.searchParams.get('request_no') || '').trim();

      // 1) Supabase member_schedule_request에서 최신 요청 목록 조회 (Supabase = Single Source of Truth)
      try {
        const sbReqs = await sbSelect('member_schedule_request', 'select=*&order=requested_at.desc');
        if (Array.isArray(sbReqs)) {
          const seenR = new Set<string>();
          const deduped: any[] = [];
          for (const r of sbReqs) {
            const rNo = String(r?.request_no || '').trim();
            if (!rNo || seenR.has(rNo)) continue;
            seenR.add(rNo);
            deduped.push(r);
          }
          baseProv.allRequests = deduped;
          if (snap.scheduleRequests) {
            snap.scheduleRequests.items = deduped;
            snap.scheduleRequests.total = deduped.length;
          }
        }
      } catch {
        // ignore
      }

      const allReqList: any[] = [
        ...(Array.isArray(snap.scheduleRequests?.items) ? snap.scheduleRequests.items : []),
        ...(Array.isArray(snap.mypage?.scheduleRequests) ? snap.mypage.scheduleRequests : []),
        ...(Array.isArray(baseProv.allRequests) ? baseProv.allRequests : []),
      ];
      let matchedReq = reqNoParam
        ? allReqList.find((r: any) => r?.request_no === reqNoParam)
        : null;
      if (!matchedReq && reqNoParam && Array.isArray(snap.mypage?.cropPlans)) {
        const cp = snap.mypage.cropPlans.find((c: any) => c?.request_no === reqNoParam);
        if (cp) {
          matchedReq = {
            request_no: cp.request_no,
            member_id: cp.email || 'CloudBae@naver.com',
            group_id: cp.group_id || 'GRP-LEAF',
            group_name: cp.group_name || '엽채류',
            crop_name: cp.crop_name || '가을배추',
            item_name_3rd: cp.cultivar_name || '불암3호',
            sido: cp.sido || '충청북도',
            sigungu: cp.sigungu || '충주시',
            eupmyeondong: cp.eupmyeondong || '단월동',
            area_pyeong: Number(cp.area_pyeong) || 300,
            planting_method: cp.planting_type || '모종',
            desired_start_date: cp.planting_date || '2026-08-25',
            expected_harvest_date: cp.expected_harvest_date || '2026-11-15',
          };
        }
      }
      if (matchedReq) {
        baseProv.activeRequest = {
          ...(baseProv.activeRequest || {}),
          ...matchedReq,
        };
      }
      const activeReq = baseProv.activeRequest || {};
      const reqKey = String(activeReq.request_no || reqNoParam || 'REQ-20261106-009');

      // 2) Supabase schedule_provision_custom_item에서 사용자 커스텀 수정 일정 조회 및 오버레이
      let customItemMap: Record<string, any> = {};
      try {
        const sbCustomRows = await sbSelect(
          'schedule_provision_custom_item',
          `select=*&request_no=eq.${encodeURIComponent(reqKey)}`
        );
        if (Array.isArray(sbCustomRows)) {
          for (const cr of sbCustomRows) {
            if (!cr?.item_id) continue;
            let parsedMats: any[] | undefined = undefined;
            if (typeof cr.materials_json === 'string' && cr.materials_json.trim()) {
              try {
                const pm = JSON.parse(cr.materials_json);
                if (Array.isArray(pm) && pm.length > 0) parsedMats = pm;
              } catch {
                // ignore
              }
            }
            customItemMap[cr.item_id] = {
              item_id: cr.item_id,
              ...(cr.start_date ? { start_date: cr.start_date, recommended_date: cr.start_date } : {}),
              ...(cr.end_date ? { end_date: cr.end_date } : {}),
              ...(cr.work_content ? { work_content: cr.work_content } : {}),
              ...(cr.climate_rule ? { climate_rule: cr.climate_rule } : {}),
              ...(cr.usage_tip ? { usage_tip: cr.usage_tip } : {}),
              ...(cr.ai_analysis_reason ? { ai_analysis_reason: cr.ai_analysis_reason } : {}),
              ...(cr.target_pgdd ? { target_pgdd: Number(cr.target_pgdd) } : {}),
              ...(parsedMats ? { materials: parsedMats } : {}),
            };
          }
          // localStorage의 커스텀 캐시도 Supabase 기준으로 일치화
          const customKey = 'hanfarm_custom_schedule_items_v1';
          const prevCustom = JSON.parse(localStorage.getItem(customKey) || '{}');
          prevCustom[reqKey] = customItemMap;
          localStorage.setItem(customKey, JSON.stringify(prevCustom));
        }
      } catch {
        // ignore network errors
      }

      const safeAreaPyeong = Math.max(10, Number(activeReq.area_pyeong || 300));
      const areaRatio = Number((safeAreaPyeong / 100).toFixed(2));
      const regionLabel =
        [activeReq.sido, activeReq.sigungu, activeReq.eupmyeondong].filter(Boolean).join(' ') ||
        '충청북도 충주시 단월동';

      const normalizeStageSingleMaterial = (it: any) => {
        const rawMats: any[] = Array.isArray(it?.materials) ? it.materials : [];
        if (rawMats.length === 0) return [];
        const sorted = [...rawMats].sort(
          (a, b) => Number(b?.match_score || 90) - Number(a?.match_score || 90)
        );
        const top = { ...sorted[0] };
        const secondScore = sorted[1]?.match_score;
        const cat = String(top.material_category || 'FERTILIZER').toUpperCase();
        const unitSpecStr = String(
          top.unit_spec || (cat === 'FERTILIZER' ? '20kg/포' : '500ml/병')
        );
        const unitMatch = unitSpecStr.match(/(포|병|봉|통|팩|판|박스|개|롤)/);
        const unitLabel = unitMatch ? unitMatch[1] : cat === 'FERTILIZER' ? '포' : '병';

        let baseUnitsPer100 = Number(top.base_units_per_100pyeong || 0);
        if (!(baseUnitsPer100 > 0)) {
          const dosageStr = String(top.dosage_per_100pyeong || '');
          const rMatch = dosageStr.match(
            /(\d+(?:\.\d+)?)\s*[~~-]\s*(\d+(?:\.\d+)?)\s*(포|병|봉|통|팩|개)/
          );
          const sMatch = dosageStr.match(/(\d+(?:\.\d+)?)\s*(포|병|봉|통|팩|개)/);
          if (rMatch) {
            baseUnitsPer100 = Number(((Number(rMatch[1]) + Number(rMatch[2])) / 2).toFixed(1));
          } else if (sMatch && Number(sMatch[1]) > 0 && Number(sMatch[1]) <= 15) {
            baseUnitsPer100 = Number(sMatch[1]);
          } else {
            baseUnitsPer100 = cat === 'FERTILIZER' ? 1.5 : 0.5;
          }
        }

        const rawNeeded = Number(((safeAreaPyeong / 100) * baseUnitsPer100).toFixed(2));
        const recommendedQty = Math.max(1, Math.ceil(rawNeeded));
        const unitPrice = Number(top.unit_price || 15000);
        const totalCost = recommendedQty * unitPrice;
        const finalScore = Number(top.match_score || 96);
        const stageTitle = String(it.sub_item_name || it.process_name || '해당 생육과정');

        const quantityCalcFormula = `재배지 ${safeAreaPyeong.toLocaleString()}평 ÷ 100평(${areaRatio}배) × 100평당 기준 ${baseUnitsPer100}${unitLabel} = 산출 ${rawNeeded}${unitLabel} → 포장단위 올림 총 ${recommendedQty}${unitLabel}(${unitSpecStr}) 필요`;
        const rationaleStage =
          top.rationale_stage ||
          `[${stageTitle}] 공정 생리 목표 달성을 위한 핵심 성분(${
            top.target_nutrient_or_pest || top.nutrient_ratio_summary || '맞춤 유효성분'
          }) 기준에 최적 부합합니다.`;
        const rationaleSoil =
          top.rationale_soil ||
          `${regionLabel} 토양검정 화학성(pH·유기물·유효인산·치환성 양이온) 진단 결과에 맞춰 양분 균형과 흡수율을 보정합니다.`;
        const rationaleClimate =
          top.rationale_climate ||
          `해당 시기 예상 기온·습도 기상 여건 및 PLS 안전사용기준을 충족하여 약해 없이 안정적인 효과를 발휘합니다.`;
        const rationaleDosage = `재배지 면적 ${safeAreaPyeong.toLocaleString()}평 기준: 100평당 기준량(${baseUnitsPer100}${unitLabel} · ${
          top.dosage_per_100pyeong || '정량 희석 살포'
        }) × 면적비율(${areaRatio}배) = ${rawNeeded}${unitLabel} 산출 → 총 ${recommendedQty}${unitLabel}(${unitSpecStr}) 필요 (예상금액 ${totalCost.toLocaleString()}원)`;

        const rationaleBullets = [
          `• [최고 추천점수 1종 선정 (${finalScore}점)] '${stageTitle}' 생육과정 후보 자재(${Math.max(
            rawMats.length,
            Number(top.candidate_pool_size || 4)
          )}종 평가${secondScore ? `, 차순위 ${secondScore}점` : ''}) 중 추천점수 1위(${finalScore}점)로 선정된 핵심 1종 제품입니다.`,
          `• [생육과정 필수 요구성분·기능 부합] ${rationaleStage}`,
          `• [토양검정 화학성 맞춤 보정] ${rationaleSoil}`,
          `• [지역 기후·PLS 안전기준 적합성] ${rationaleClimate}`,
          `• [재배지 평수(${safeAreaPyeong.toLocaleString()}평) 기반 필요 갯수 산출] ${rationaleDosage}`,
        ];

        return [
          {
            ...top,
            match_score: finalScore,
            unit_spec: unitSpecStr,
            unit_label: unitLabel,
            unit_price: unitPrice,
            area_pyeong: safeAreaPyeong,
            area_ratio: areaRatio,
            base_units_per_100pyeong: baseUnitsPer100,
            raw_needed_units: rawNeeded,
            recommended_qty: recommendedQty,
            total_cost: totalCost,
            quantity_calc_formula: quantityCalcFormula,
            recommended_for_area: `재배지 ${safeAreaPyeong.toLocaleString()}평 계산: 총 ${recommendedQty}${unitLabel}(${unitSpecStr}) 필요 (100평당 ${baseUnitsPer100}${unitLabel} × ${areaRatio}배 산출 · 권장 구매 ${recommendedQty}개)`,
            rationale_top1: rationaleBullets[0].replace(/^•\s*/, ''),
            rationale_stage: rationaleStage,
            rationale_soil: rationaleSoil,
            rationale_climate: rationaleClimate,
            rationale_dosage: rationaleDosage,
            rationale_bullets: rationaleBullets,
            selection_rationale: rationaleBullets.join('\n'),
            is_top1_recommended: true,
          },
        ];
      };

      const genModuleConfig = loadScheduleGenerationModuleFromStorage();
      const modFlags = getEnabledModuleFlags(genModuleConfig);
      baseProv.appliedGenerationModule = genModuleConfig;

      const shiftYmdByDays = (ymd: string, deltaDays: number): string => {
        if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd) || deltaDays === 0) return ymd;
        const [y, m, d] = ymd.split('-').map(Number);
        const dt = new Date(Date.UTC(y || 2026, (m || 8) - 1, d || 25));
        dt.setUTCDate(dt.getUTCDate() + deltaDays);
        return dt.toISOString().slice(0, 10);
      };

      const calcDiffDaysFromBase = (baseYmd: string, targetYmd: string): number => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(baseYmd) || !/^\d{4}-\d{2}-\d{2}$/.test(targetYmd)) return 0;
        const [by, bm, bd] = baseYmd.split('-').map(Number);
        const [ty, tm, td] = targetYmd.split('-').map(Number);
        const bMs = Date.UTC(by, bm - 1, bd);
        const tMs = Date.UTC(ty, tm - 1, td);
        return Math.round((tMs - bMs) / (24 * 3600 * 1000));
      };

      const cropProfile = resolveCropAgronomicProfile(
        String(activeReq.crop_name || '가을배추'),
        String(activeReq.crop_id || ''),
        String(activeReq.cultivation_type || activeReq.system_name || '노지')
      );
      const basePlantingYmd = String(activeReq.desired_start_date || cropProfile.defaultPlantingDate || '2026-08-25');
      const desiredStartDeltaDays = calcDiffDaysFromBase('2026-08-25', basePlantingYmd);

      const applyModuleToScheduleItem = (it: any, itemIdx?: number) => {
        const stepOrder = Number(it.step_order || (itemIdx !== undefined ? itemIdx + 1 : 1));
        const profStg = cropProfile.stages[stepOrder - 1] || cropProfile.stages[itemIdx ?? 0];
        let modDeltaDays = 0;
        const isSeedReq =
          cropProfile.propagationMethod !== 'TRANSPLANT' ||
          String(activeReq.planting_method || '').includes('씨') ||
          String(activeReq.planting_method || '').includes('직파') ||
          String(activeReq.planting_method || '').includes('종구') ||
          String(activeReq.planting_method || '').includes('종서');
        if (!isSeedReq && modFlags.seedling_opt_temp_filter === false) {
          modDeltaDays -= 1;
        }
        if (isSeedReq && modFlags.seed_germination_early_start === false) {
          modDeltaDays += 2;
        }
        if (modFlags.soil_topo_microclimate_offset === false && stepOrder <= 3) {
          modDeltaDays += 1;
        }
        if (modFlags.ai_multivariate_pgdd_model === false && stepOrder >= 8) {
          modDeltaDays += Math.min(3, Math.floor((stepOrder - 7) / 3));
        }
        if (modFlags.ai_work_date_optimizer === false) {
          modDeltaDays += stepOrder % 2 === 0 ? -1 : 0;
        }

        const customOverlay = customItemMap[it.item_id] || {};
        const hasCustomStart = Boolean(customOverlay.start_date);
        const spanDays = Math.max(1, Number(profStg?.spanDays || 3));
        const profileStartDate = profStg
          ? shiftYmdByDays(basePlantingYmd, Number(profStg.offsetDays || 0) + modDeltaDays)
          : shiftYmdByDays(String(it.start_date || ''), desiredStartDeltaDays + modDeltaDays);
        const profileEndDate = profStg
          ? shiftYmdByDays(profileStartDate, Math.max(1, spanDays - 1))
          : shiftYmdByDays(String(it.end_date || it.start_date || ''), desiredStartDeltaDays + modDeltaDays);

        const adjStartDate = hasCustomStart ? customOverlay.start_date : profileStartDate;
        const adjEndDate = customOverlay.end_date ? customOverlay.end_date : profileEndDate;

        const activeRuleLabels: string[] = [];
        if (modFlags.past_climate_blend_avg) activeRuleLabels.push('작년+올해예측 평균(BLENDED_AVG)');
        else activeRuleLabels.push('작년기후 단독(예측혼합 해제)');
        if (modFlags.regional_pgdd_matching) activeRuleLabels.push('지역별 PGDD 매칭');
        if (modFlags.ai_multivariate_pgdd_model) activeRuleLabels.push('AI-PGDD 다변량 추론');
        if (modFlags.ai_work_date_optimizer) activeRuleLabels.push('AI 작업적기 보정');

        const baseReason = String(
          customOverlay.ai_analysis_reason ||
            `[${activeReq.sido || '충청북도'} ${activeReq.sigungu || '충주시'} ${activeReq.eupmyeondong || '단월동'} · ${activeReq.crop_name || cropProfile.displayName}] 목표 적산온도 ${profStg?.targetPgdd ?? it.target_pgdd ?? 0}℃ 및 한계온도(${cropProfile.minTemp}~${cropProfile.maxTemp}℃ · 최적 ${cropProfile.optTempMin}~${cropProfile.optTempMax}℃) 기준 추천일 ${adjStartDate} 산출`
        );
        const modulePrefix = `[적용모듈: ${activeRuleLabels.join(' · ')}] `;

        const stageColorBySlot: Record<string, string> = {
          'STG-PREP': '#64748b',
          'STG-NURSERY': '#2563eb',
          'STG-PLANT': '#0d9488',
          'STG-GROWTH': '#22a559',
          'STG-PEST': '#d4941e',
          'STG-HARVEST': '#d96b38',
        };

        const mergedItem = {
          ...it,
          ...(profStg
            ? {
                stage_slot_key: profStg.stageGroupId,
                stage_group_id: profStg.stageGroupId,
                stage_group_code: profStg.stageGroupId,
                stage_group_name: profStg.stageGroupName,
                stage_color: stageColorBySlot[profStg.stageGroupId] || it.stage_color || '#22a559',
                sub_item_name: profStg.subItemName,
                bar_label: profStg.subItemName,
                process_code: profStg.processCode,
                process_name: profStg.processName,
                target_pgdd: profStg.targetPgdd,
                is_after_planting: profStg.offsetDays >= 0,
                icon_type: profStg.iconType,
                work_content: `[${activeReq.sido || '충청북도'} ${activeReq.sigungu || '충주시'} ${activeReq.eupmyeondong || '단월동'} · ${activeReq.crop_name || cropProfile.displayName}(${activeReq.item_name_3rd || ''}) ${safeAreaPyeong.toLocaleString()}평 · 추천일 ${adjStartDate}] ${profStg.workContent}`,
                usage_tip: profStg.usageTip,
                climate_rule: profStg.climateRule,
              }
            : {}),
          ...customOverlay,
          start_date: adjStartDate,
          recommended_date: adjStartDate,
          end_date: adjEndDate,
          ai_analysis_reason: baseReason.startsWith('[적용모듈:')
            ? baseReason
            : `${modulePrefix}${baseReason}`,
        };
        const mats = normalizeStageSingleMaterial(mergedItem);
        if (profStg && mats.length > 0 && !customOverlay.materials_json) {
          mats[0] = {
            ...mats[0],
            product_name: profStg.materialName || mats[0].product_name,
            sub_type: profStg.materialSubLabel || mats[0].sub_type,
            image_url: profStg.materialThumb || mats[0].image_url,
            usage_amount_per_100pyeong: profStg.usageAmountPer100Pyeong,
            dilution_text: profStg.dilutionText,
            usage_method: profStg.usageMethod,
            usage_caution: profStg.usageCaution,
          };
        }
        if (modFlags.ai_stage_agro_recommender === false && mats.length > 0) {
          mats[0] = {
            ...mats[0],
            selection_rationale: `[표준 자재 매칭 — AI 소견서 생성 미적용] ${mats[0].rationale_stage || ''}`,
          };
        }
        return {
          ...mergedItem,
          materials: mats,
        };
      };

      if (Array.isArray(baseProv.scheduleItems)) {
        baseProv.scheduleItems = baseProv.scheduleItems.map((it: any, idx: number) =>
          applyModuleToScheduleItem(it, idx)
        );
      }
      if (Array.isArray(baseProv.stageGroups)) {
        const byItemId = new Map<string, any>();
        (baseProv.scheduleItems || []).forEach((it: any) => byItemId.set(it.item_id, it));
        baseProv.stageGroups = baseProv.stageGroups.map((grp: any) => {
          const items = Array.isArray(grp.items)
            ? grp.items.map((gi: any) => {
                const fromSchedule = byItemId.get(gi.item_id);
                if (fromSchedule) return fromSchedule;
                return applyModuleToScheduleItem(gi);
              })
            : [];
          return {
            ...grp,
            stage_group_name: items[0]?.stage_group_name || grp.stage_group_name,
            stage_color: items[0]?.stage_color || grp.stage_color,
            items,
          };
        });
      }

      try {
        const dbKey = 'hanfarm_schedule_stage_recommendations_db_v1';
        const prevDb = JSON.parse(localStorage.getItem(dbKey) || '{}');
        prevDb[reqKey] = (baseProv.scheduleItems || []).map((it: any) => ({
          request_no: reqKey,
          item_id: it.item_id,
          process_code: it.process_code,
          stage_group_name: it.stage_group_name,
          sub_item_name: it.sub_item_name,
          area_pyeong: safeAreaPyeong,
          recommended_material: it.materials?.[0] || null,
          updated_at: new Date().toISOString(),
        }));
        localStorage.setItem(dbKey, JSON.stringify(prevDb));
      } catch {
        // ignore storage quota errors
      }

      return jsonResponse(baseProv);
    }
    if (p === '/api/ templates' || p === '/api/templates') {
      const tplContainer = (snap.templates = snap.templates || { items: [] });
      let list: any[] = Array.isArray(tplContainer.items) ? [...tplContainer.items] : [];
      if (method === 'POST') {
        const body = parseBody(init);
        const tplRow = {
          template_id: String(body.template_id || '').trim(),
          group_id: String(body.group_id || '').trim(),
          crop_id: String(body.crop_id || 'CRP-CABBAGE').trim(),
          cultivar_id: String(body.cultivar_id || '').trim(),
          system_id: String(body.system_id || 'SYS-CAB-AUT').trim(),
          bjd_code: String(body.bjd_code || '4313010700').trim(),
          sido: String(body.sido || '충청북도').trim(),
          sigungu: String(body.sigungu || '충주시').trim(),
          eupmyeondong: String(body.eupmyeondong || '단월동').trim(),
          step_order: Number(body.step_order) || 1,
          item_type: String(body.item_type || 'WORK').trim(),
          item_category: String(body.item_category || 'MAJOR').trim(),
          item_code: String(body.item_code || 'PRC-01').trim(),
          item_name: String(body.item_name || '').trim(),
          target_gdd_ratio: Number(body.target_gdd_ratio) || 0,
          target_pgdd: Number(body.target_pgdd) || 0,
          days_from_start: Number(body.days_from_start) || 0,
          tolerance_days: Number(body.tolerance_days) || 3,
          guide_criteria: String(body.guide_criteria || '').trim(),
          climate_countermeasure: String(body.climate_countermeasure || '').trim(),
        };
        const idx = list.findIndex((t) => t.template_id === tplRow.template_id);
        if (idx >= 0) list[idx] = { ...list[idx], ...tplRow };
        else list.push(tplRow);
        tplContainer.items = list;
        await sbUpsert('standard_template', tplRow, 'template_id').catch(() => {});
        return jsonResponse({ ok: true, item: tplRow });
      }
      try {
        const sbTpls = await sbSelect(
          'standard_template',
          'select=*&order=system_id.asc,cultivar_id.asc,step_order.asc'
        );
        if (Array.isArray(sbTpls) && sbTpls.length > 0) {
          const tMap = new Map<string, any>();
          for (const t of list) {
            if (t?.template_id) tMap.set(t.template_id, t);
          }
          for (const rt of sbTpls) {
            if (rt?.template_id) tMap.set(rt.template_id, { ...(tMap.get(rt.template_id) || {}), ...rt });
          }
          list = Array.from(tMap.values());
          tplContainer.items = list;
        }
      } catch {
        // ignore network errors
      }
      return jsonResponse({ items: list });
    }
    if (p === '/api/templates/delete' && method === 'POST') {
      const { template_id } = parseBody(init);
      const tplContainer = (snap.templates = snap.templates || { items: [] });
      if (Array.isArray(tplContainer.items)) {
        tplContainer.items = tplContainer.items.filter((t: any) => t.template_id !== template_id);
      }
      if (template_id) {
        await sbDelete(
          'standard_template',
          `template_id=eq.${encodeURIComponent(String(template_id))}`
        ).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }
    if (p === '/api/histories') {
      return jsonResponse(snap.histories || { requests: [], logs: [] });
    }
    if (p === '/api/prescriptions') {
      return jsonResponse(snap.prescriptions || { soilStandards: [], materials: [] });
    }
    if (p === '/api/weather') {
      return jsonResponse({
        stations: snap.overview?.stations || [],
        dailyData: [],
        corrections: [],
        syncLogs: [],
      });
    }

    // 5. 주소록 관리 (지번 주소 · 도로명 주소 · 회원 주소검색 · 법정동 주소)
    if (p === '/api/addresses/meta') {
      return jsonResponse(
        snap.addressesMeta?.sidos?.length
          ? snap.addressesMeta
          : {
              totalCount: getKoreaAddressesCache().length,
              sidos: KOREA_SIDO_LIST,
              sigungusBySido: KOREA_SIGUNGUS_BY_SIDO,
            }
      );
    }

    if (p === '/api/addresses') {
      const sido = (u.searchParams.get('sido') || '').trim();
      const sigungu = (u.searchParams.get('sigungu') || '').trim();
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, Number(u.searchParams.get('page')) || 1);
      const pageSize = Math.max(1, Math.min(200, Number(u.searchParams.get('pageSize')) || 50));

      const allAddr = getKoreaAddressesCache();
      const filtered = allAddr.filter((it) => {
        if (sido && sido !== 'ALL' && it.sido !== sido) return false;
        if (sigungu && sigungu !== 'ALL' && it.sigungu !== sigungu) return false;
        if (q) {
          const hay = `${it.full_address} ${it.sido} ${it.sigungu} ${it.eupmyeondong} ${it.bjd_code}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      return jsonResponse({
        items,
        total,
        page: safePage,
        pageSize,
        totalPages,
      });
    }

    if (p === '/api/jibun-addresses') {
      const sido = (u.searchParams.get('sido') || '').trim();
      const sigungu = (u.searchParams.get('sigungu') || '').trim();
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, Number(u.searchParams.get('page')) || 1);
      const pageSize = Math.max(1, Math.min(200, Number(u.searchParams.get('pageSize')) || 50));

      const { jibunList } = getRoadAndJibunCache();
      const filtered = jibunList.filter((it) => {
        if (sido && sido !== 'ALL' && it.sido !== sido) return false;
        if (sigungu && sigungu !== 'ALL' && it.sigungu !== sigungu) return false;
        if (q) {
          const hay = `${it.full_jibun_address} ${it.sido} ${it.sigungu} ${it.eupmyeondong} ${it.bjd_code} ${it.postal_code}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      return jsonResponse({ items, total, page: safePage, pageSize, totalPages });
    }

    if (p === '/api/jibun-addresses/save' && method === 'POST') {
      const body = parseBody(init);
      const { jibunList } = getRoadAndJibunCache();
      const jibunNoStr =
        Number(body.jibun_sub_no) > 0
          ? `${body.jibun_main_no}-${body.jibun_sub_no}`
          : `${body.jibun_main_no || 100}`;
      const full_jibun_address = `${body.sido} ${body.sigungu} ${body.eupmyeondong}${
        body.ri_name ? ` ${body.ri_name}` : ''
      } ${jibunNoStr}`;
      const idx = jibunList.findIndex((x) => x.bjd_code === body.bjd_code);
      const item = { ...(idx >= 0 ? jibunList[idx] : {}), ...body, full_jibun_address };
      if (idx >= 0) jibunList[idx] = item;
      else jibunList.unshift(item);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/jibun-addresses/delete' && method === 'POST') {
      const { bjd_code } = parseBody(init);
      const cache = getRoadAndJibunCache();
      cache.jibunList = cache.jibunList.filter((x) => x.bjd_code !== bjd_code);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/road-addresses') {
      const sido = (u.searchParams.get('sido') || '').trim();
      const sigungu = (u.searchParams.get('sigungu') || '').trim();
      const q = (u.searchParams.get('q') || '').trim().toLowerCase();
      const page = Math.max(1, Number(u.searchParams.get('page')) || 1);
      const pageSize = Math.max(1, Math.min(200, Number(u.searchParams.get('pageSize')) || 50));

      const { roadList } = getRoadAndJibunCache();
      const filtered = roadList.filter((it) => {
        if (sido && sido !== 'ALL' && it.sido !== sido) return false;
        if (sigungu && sigungu !== 'ALL' && it.sigungu !== sigungu) return false;
        if (q) {
          const hay = `${it.full_road_address} ${it.road_name} ${it.building_name} ${it.sido} ${it.sigungu} ${it.eupmyeondong} ${it.road_code} ${it.postal_code}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
      return jsonResponse({ items, total, page: safePage, pageSize, totalPages });
    }

    if (p === '/api/road-addresses/save' && method === 'POST') {
      const body = parseBody(init);
      const { roadList } = getRoadAndJibunCache();
      const bldgNoStr =
        Number(body.building_sub_no) > 0
          ? `${body.building_main_no}-${body.building_sub_no}`
          : `${body.building_main_no || 10}`;
      const full_road_address = `${body.sido} ${body.sigungu} ${body.road_name} ${bldgNoStr} (${body.eupmyeondong}${
        body.building_name ? `, ${body.building_name}` : ''
      })`;
      const idx = roadList.findIndex((x) => x.road_code === body.road_code);
      const item = { ...(idx >= 0 ? roadList[idx] : {}), ...body, full_road_address };
      if (idx >= 0) roadList[idx] = item;
      else roadList.unshift(item);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/road-addresses/delete' && method === 'POST') {
      const { road_code } = parseBody(init);
      const cache = getRoadAndJibunCache();
      cache.roadList = cache.roadList.filter((x) => x.road_code !== road_code);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/member-address/search') {
      const rawQ = (u.searchParams.get('q') || '').trim();
      const limit = Math.max(1, Math.min(100, Number(u.searchParams.get('limit')) || 25));
      if (!rawQ) return jsonResponse({ items: [], total: 0 });
      const sidoAliasMap: Record<string, string> = {
        서울: '서울특별시', 서울시: '서울특별시', 서울특별시: '서울특별시',
        부산: '부산광역시', 부산시: '부산광역시', 부산광역시: '부산광역시',
        대구: '대구광역시', 대구시: '대구광역시', 대구광역시: '대구광역시',
        인천: '인천광역시', 인천시: '인천광역시', 인천광역시: '인천광역시',
        광주: '광주광역시', 광주시: '광주광역시', 광주광역시: '광주광역시',
        대전: '대전광역시', 대전시: '대전광역시', 대전광역시: '대전광역시',
        울산: '울산광역시', 울산시: '울산광역시', 울산광역시: '울산광역시',
        세종: '세종특별자치시', 세종시: '세종특별자치시', 세종특별자치시: '세종특별자치시',
        경기: '경기도', 경기도: '경기도',
        강원: '강원특별자치도', 강원도: '강원특별자치도', 강원특별자치도: '강원특별자치도',
        충북: '충청북도', 충청북도: '충청북도',
        충남: '충청남도', 충청남도: '충청남도',
        전북: '전북특별자치도', 전라북도: '전북특별자치도', 전북특별자치도: '전북특별자치도',
        전남: '전라남도', 전라남도: '전라남도',
        경북: '경상북도', 경상북도: '경상북도',
        경남: '경상남도', 경상남도: '경상남도',
        제주: '제주특별자치도', 제주도: '제주특별자치도', 제주특별자치도: '제주특별자치도',
      };
      const tokens = rawQ
        .replace(/[(),]/g, ' ')
        .split(/\s+/)
        .map((t) => (sidoAliasMap[t.trim()] || t.trim()).toLowerCase())
        .filter(Boolean);
      const { roadList, jibunList } = getRoadAndJibunCache();
      const jibunByBjd = new Map(jibunList.map((j) => [j.bjd_code, j]));
      const items: any[] = [];
      for (const r of roadList) {
        const j = jibunByBjd.get(r.bjd_code);
        const hay = `${r.full_road_address} ${j?.full_jibun_address || ''} ${r.road_name} ${r.building_name} ${r.eupmyeondong} ${r.sigungu} ${r.sido} ${r.postal_code}`.toLowerCase();
        if (tokens.every((tk) => hay.includes(tk))) {
          items.push({
            ...r,
            ri_name: j?.ri_name || '',
            jibun_main_no: j?.jibun_main_no || 100,
            jibun_sub_no: j?.jibun_sub_no || 0,
            full_jibun_address: j?.full_jibun_address || `${r.sido} ${r.sigungu} ${r.eupmyeondong} 100`,
          });
          if (items.length >= limit) break;
        }
      }
      if (items.length === 0) {
        const roadMatch = rawQ.match(/([가-힣0-9]+(?:대로|로|길))\s*(\d+)(?:-(\d+))?/);
        const roadStem = roadMatch?.[1]
          ? roadMatch[1].replace(/(?:중앙로|순환로|번영로|문화로|평화로|농공로|들녘길|청사로|역전로|대로|로|길)$/, '').toLowerCase()
          : '';
        const regionTokens = [
          ...tokens.filter((tk) => !/^\d+(?:-\d+)?$/.test(tk) && !/(?:대로|로|길)$/.test(tk)),
          ...(roadStem ? [roadStem] : []),
        ];
        const candidateRows = roadList.filter((r) => {
          const hay = `${r.sido} ${r.sigungu} ${r.eupmyeondong}`.toLowerCase();
          return regionTokens.length > 0 && regionTokens.every((tk) => hay.includes(tk));
        });
        const fallbackRows =
          candidateRows.length > 0
            ? candidateRows
            : roadList.filter((r) => {
                const baseTokens = tokens.filter((tk) => !/^\d+(?:-\d+)?$/.test(tk) && !/(?:대로|로|길)$/.test(tk));
                const hay = `${r.sido} ${r.sigungu} ${r.eupmyeondong}`.toLowerCase();
                return baseTokens.length > 0 && baseTokens.every((tk) => hay.includes(tk));
              });
        for (const r of fallbackRows) {
          const j = jibunByBjd.get(r.bjd_code);
          const baseItem = {
            ...r,
            ri_name: j?.ri_name || '',
            jibun_main_no: j?.jibun_main_no || 100,
            jibun_sub_no: j?.jibun_sub_no || 0,
            full_jibun_address: j?.full_jibun_address || `${r.sido} ${r.sigungu} ${r.eupmyeondong} 100`,
          };
          if (roadMatch && items.length === 0) {
            const customRoadName = roadMatch[1];
            const customMainNo = Number(roadMatch[2]) || 100;
            const customSubNo = Number(roadMatch[3]) || 0;
            const noStr = customSubNo > 0 ? `${customMainNo}-${customSubNo}` : `${customMainNo}`;
            items.push({
              ...baseItem,
              road_name: customRoadName,
              building_main_no: customMainNo,
              building_sub_no: customSubNo,
              full_road_address: `${r.sido} ${r.sigungu} ${customRoadName} ${noStr} (${r.eupmyeondong})`,
            });
          }
          items.push(baseItem);
          if (items.length >= limit) break;
        }
      }
      return jsonResponse({ items, total: items.length });
    }

    if (
      p === '/api/payment-bank-accounts' ||
      p === '/api/payment-bank-accounts/set-primary' ||
      p === '/api/payment-bank-accounts/toggle-active' ||
      p === '/api/payment-bank-accounts/delete'
    ) {
      const BANK_KEY = 'hanfarm_payment_bank_accounts_v1';
      let currentItems: any[] = [];
      try {
        const saved = localStorage.getItem(BANK_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            currentItems = parsed;
          }
        }
      } catch {
        // ignore
      }
      if (currentItems.length === 0) {
        currentItems = Array.isArray(snap.paymentBankAccounts?.items)
          ? [...snap.paymentBankAccounts.items]
          : [
              {
                account_id: 'ACC-NH-001',
                bank_code: '011',
                bank_name: 'NH농협은행',
                account_number: '301-0348-9120-81',
                account_holder: '(주)한팜',
                account_purpose: '비료·영양재·병해충관리제 통합 구입 결제',
                branch_name: '충주기업금융지점',
                is_primary: 1,
                is_active: 1,
                auto_confirm_enabled: 1,
                cash_receipt_info: '현금영수증(소득공제/지출증빙) 및 전자세금계산서 100% 발행 가능',
                transfer_guide_memo:
                  '입금자명을 주문자 성함(또는 농장명)과 동일하게 입력해 주시면 자동 입금확인 처리됩니다.',
                sort_order: 1,
              },
            ];
      }

      if (p === '/api/payment-bank-accounts/set-primary' && method === 'POST') {
        const targetId = String(body.account_id || '').trim();
        currentItems = currentItems.map((acc: any) => ({
          ...acc,
          is_primary: acc.account_id === targetId ? 1 : 0,
          is_active: acc.account_id === targetId ? 1 : acc.is_active,
        }));
        try {
          localStorage.setItem(BANK_KEY, JSON.stringify(currentItems));
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true });
      }

      if (p === '/api/payment-bank-accounts/toggle-active' && method === 'POST') {
        const targetId = String(body.account_id || '').trim();
        const nextVal = body.is_active ? 1 : 0;
        currentItems = currentItems.map((acc: any) =>
          acc.account_id === targetId ? { ...acc, is_active: nextVal } : acc
        );
        try {
          localStorage.setItem(BANK_KEY, JSON.stringify(currentItems));
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true });
      }

      if (p === '/api/payment-bank-accounts/delete' && method === 'POST') {
        const targetId = String(body.account_id || '').trim();
        currentItems = currentItems.filter((acc: any) => acc.account_id !== targetId);
        try {
          localStorage.setItem(BANK_KEY, JSON.stringify(currentItems));
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true });
      }

      if (p === '/api/payment-bank-accounts' && method === 'POST') {
        const accountId = String(body.account_id || '').trim().toUpperCase();
        const isPrimary = body.is_primary ? 1 : 0;
        if (isPrimary === 1) {
          currentItems = currentItems.map((acc: any) => ({ ...acc, is_primary: 0 }));
        }
        const newRow = {
          account_id: accountId,
          bank_code: String(body.bank_code || '011').trim(),
          bank_name: String(body.bank_name || 'NH농협은행').trim(),
          account_number: String(body.account_number || '').trim(),
          account_holder: String(body.account_holder || '(주)한팜').trim(),
          account_purpose: String(body.account_purpose || '비료·영양재·병해충관리제 통합 구입 결제').trim(),
          branch_name: String(body.branch_name || '').trim(),
          is_primary: isPrimary,
          is_active: body.is_active === undefined ? 1 : body.is_active ? 1 : 0,
          auto_confirm_enabled: body.auto_confirm_enabled === undefined ? 1 : body.auto_confirm_enabled ? 1 : 0,
          cash_receipt_info: String(
            body.cash_receipt_info || '현금영수증(소득공제/지출증빙) 및 전자세금계산서 100% 발행 가능'
          ).trim(),
          transfer_guide_memo: String(
            body.transfer_guide_memo ||
              '입금자명을 주문자 성함(또는 농장명)과 동일하게 입력해 주시면 자동 입금확인 처리됩니다.'
          ).trim(),
          sort_order: Number(body.sort_order) || 1,
          updated_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
        };
        const existsIdx = currentItems.findIndex((acc: any) => acc.account_id === accountId);
        if (existsIdx >= 0) {
          currentItems[existsIdx] = newRow;
        } else {
          currentItems.push(newRow);
        }
        try {
          localStorage.setItem(BANK_KEY, JSON.stringify(currentItems));
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true, item: newRow });
      }

      const sorted = [...currentItems].sort(
        (a: any, b: any) => Number(b.is_primary || 0) - Number(a.is_primary || 0)
      );
      const primaryAccount = sorted.find((a: any) => Number(a.is_primary) === 1) || sorted[0] || null;
      return jsonResponse({
        items: sorted,
        totalCount: sorted.length,
        activeCount: sorted.filter((a: any) => Number(a.is_active) === 1).length,
        primaryAccount,
      });
    }
    if (p === '/api/crop-growth-process-plans') {
      const cgpContainer = (snap.cropGrowthPlans = snap.cropGrowthPlans || { items: [], allMaterials: [] });
      let list: any[] = Array.isArray(cgpContainer.items) ? [...cgpContainer.items] : [];
      if (method === 'POST') {
        const b = parseBody(init);
        const planId = String(b.plan_id || '').trim();
        const cleanedProcessName = String(b.process_name || '').split('(')[0].trim();
        const materialsArr = Array.isArray(b.required_materials)
          ? b.required_materials
          : (() => {
              try {
                return JSON.parse(b.required_materials_json || '[]');
              } catch {
                return [];
              }
            })();
        const rowData = {
          plan_id: planId,
          group_id: String(b.group_id || '').trim(),
          group_name: String(b.group_name || '').trim(),
          crop_id: String(b.crop_id || '').trim(),
          crop_name: String(b.crop_name || '').trim(),
          cultivar_id: String(b.cultivar_id || '').trim(),
          cultivar_name: String(b.cultivar_name || '').trim(),
          template_id: String(b.template_id || '').trim(),
          process_code: String(b.process_code || 'PRC-01').trim(),
          process_name: cleanedProcessName,
          process_type: String(b.process_type || 'STG-GROWTH').trim(),
          step_order: Number(b.step_order) || 1,
          target_pgdd: Number(b.target_pgdd) || 0,
          start_date: String(b.start_date || '').trim(),
          end_date: String(b.end_date || '').trim(),
          work_content: String(b.work_content || '').slice(0, 1000),
          required_materials_json: JSON.stringify(materialsArr),
          usage_tip: String(b.usage_tip || '').slice(0, 1000),
          updated_at: getKstNowStr(),
        };
        const idx = list.findIndex((it) => it.plan_id === planId);
        const fullItem = { ...rowData, required_materials: materialsArr };
        if (idx >= 0) list[idx] = { ...list[idx], ...fullItem };
        else list.push(fullItem);
        cgpContainer.items = list;
        await sbUpsert('crop_growth_process_plan', rowData, 'plan_id').catch(() => {});
        return jsonResponse({ ok: true, item: fullItem });
      }
      try {
        const sbPlans = await sbSelect(
          'crop_growth_process_plan',
          'select=*&order=group_id.asc,crop_id.asc,cultivar_id.asc,step_order.asc'
        );
        if (Array.isArray(sbPlans) && sbPlans.length > 0) {
          const pMap = new Map<string, any>();
          for (const it of list) {
            if (it?.plan_id) pMap.set(it.plan_id, it);
          }
          for (const rp of sbPlans) {
            if (!rp?.plan_id) continue;
            let parsedMaterials: any[] = [];
            try {
              parsedMaterials = JSON.parse(rp.required_materials_json || '[]');
            } catch {
              parsedMaterials = [];
            }
            pMap.set(rp.plan_id, {
              ...(pMap.get(rp.plan_id) || {}),
              ...rp,
              required_materials: parsedMaterials,
            });
          }
          list = Array.from(pMap.values());
          cgpContainer.items = list;
        }
      } catch {
        // ignore network errors
      }
      return jsonResponse({
        ...cgpContainer,
        items: list,
        totalCount: list.length,
      });
    }
    if (p === '/api/crop-growth-process-plans/delete' && method === 'POST') {
      const { plan_id } = parseBody(init);
      const cgpContainer = (snap.cropGrowthPlans = snap.cropGrowthPlans || { items: [] });
      if (Array.isArray(cgpContainer.items)) {
        cgpContainer.items = cgpContainer.items.filter((it: any) => it.plan_id !== plan_id);
      }
      if (plan_id) {
        await sbDelete(
          'crop_growth_process_plan',
          `plan_id=eq.${encodeURIComponent(String(plan_id))}`
        ).catch(() => {});
      }
      return jsonResponse({ ok: true });
    }
    if (p === '/api/agro-recommendation-module') {
      return jsonResponse(snap.agroRecModule || {});
    }

    // 6. 설문조사 관리 (외부 /survey 참여 응답 수집 · 양식 수정 · 실시간 통계 산출 · Supabase 클라우드 실시간 동기화)
    if (
      p === '/api/surveys' ||
      p === '/api/surveys/public' ||
      p === '/api/surveys/save' ||
      p === '/api/surveys/delete' ||
      p === '/api/surveys/submit' ||
      p === '/api/surveys/response/delete'
    ) {
      const FORMS_KEY = 'hanfarm_surveys_forms_v1';
      const RESPS_KEY = 'hanfarm_surveys_responses_v1';

      const normalizeFormItem = (raw: any) => {
        if (!raw || typeof raw !== 'object') return raw;
        let questions = Array.isArray(raw.questions) && raw.questions.length > 0 ? raw.questions : [];
        if (questions.length === 0 && typeof raw.questions_json === 'string' && raw.questions_json.trim()) {
          try {
            const parsed = JSON.parse(raw.questions_json);
            if (Array.isArray(parsed)) questions = parsed;
          } catch {
            // ignore
          }
        }
        return {
          ...raw,
          survey_id: String(raw.survey_id || 'SURV-HANFARM-2026').trim(),
          title: String(raw.title || '한팜 맞춤형 재배관리 서비스 수요조사').trim(),
          greeting_text: String(raw.greeting_text || '안녕하세요.').trim(),
          intro_text: String(
            raw.intro_text ||
              '한팜(HANFARM)은 농업인이 보다 쉽고 효율적으로 작물을 재배할 수 있도록 맞춤형 재배일정 및 AI 병해충 진단 서비스를 개발하고 있습니다.'
          ).trim(),
          duration_text: String(
            raw.duration_text ||
              '본 설문은 서비스 개발과 적정 구독료 설정을 위한 조사이며, 약 2~3분 정도 소요됩니다.'
          ).trim(),
          notice_text: String(
            raw.notice_text ||
              '※ 본 설문은 맞춤형 재배일정과 AI 병해충 진단이 실제 농작업에 활용할 수 있을 만큼 충분한 정확도와 신뢰성을 갖추었다는 가정하에 응답해 주시기 바랍니다.'
          ).trim(),
          footer_title: String(raw.footer_title || '설문에 참여해 주셔서 감사합니다.').trim(),
          footer_sub: String(
            raw.footer_sub ||
              '본 설문 결과는 한팜의 서비스 개발 및 사업성 검토를 위한 목적으로 활용됩니다.'
          ).trim(),
          is_active: raw.is_active === undefined ? 1 : Number(raw.is_active) ? 1 : 0,
          updated_at: String(raw.updated_at || '2026-11-09 22:28:31'),
          questions,
          questions_json: JSON.stringify(questions),
        };
      };

      const toSupabaseFormRow = (form: any) => {
        const norm = normalizeFormItem(form);
        return {
          survey_id: norm.survey_id,
          title: norm.title,
          greeting_text: norm.greeting_text,
          intro_text: norm.intro_text,
          duration_text: norm.duration_text,
          notice_text: norm.notice_text,
          footer_title: norm.footer_title,
          footer_sub: norm.footer_sub,
          questions_json: norm.questions_json,
          is_active: norm.is_active,
          updated_at: norm.updated_at,
        };
      };

      const normalizeRespItem = (raw: any) => {
        if (!raw || typeof raw !== 'object') return raw;
        let q3Crops = Array.isArray(raw.q3_crops) ? raw.q3_crops : [];
        if (q3Crops.length === 0 && typeof raw.q3_crops_json === 'string' && raw.q3_crops_json.trim()) {
          try {
            const parsed = JSON.parse(raw.q3_crops_json);
            if (Array.isArray(parsed)) q3Crops = parsed;
          } catch {
            // ignore
          }
        }
        let answersMap = raw.answers_map && typeof raw.answers_map === 'object' ? raw.answers_map : {};
        if (Object.keys(answersMap).length === 0 && typeof raw.answers_json === 'string' && raw.answers_json.trim()) {
          try {
            const parsed = JSON.parse(raw.answers_json);
            if (parsed && typeof parsed === 'object') answersMap = parsed;
          } catch {
            // ignore
          }
        }
        return {
          ...raw,
          q3_crops: q3Crops,
          q3_crops_json: JSON.stringify(q3Crops),
          answers_map: answersMap,
          answers_json: JSON.stringify(answersMap),
        };
      };

      const toSupabaseRespRow = (resp: any) => {
        const norm = normalizeRespItem(resp);
        return {
          response_id: String(norm.response_id || ''),
          survey_id: String(norm.survey_id || 'SURV-HANFARM-2026'),
          respondent_name: String(norm.respondent_name || '익명 농업인'),
          respondent_region: String(norm.respondent_region || ''),
          respondent_contact: String(norm.respondent_contact || ''),
          q1_age: String(norm.q1_age || ''),
          q2_scale: String(norm.q2_scale || ''),
          q3_crops_json: norm.q3_crops_json,
          q3_other_text: String(norm.q3_other_text || ''),
          q4_difficulty: String(norm.q4_difficulty || ''),
          q5_schedule_intent: String(norm.q5_schedule_intent || ''),
          q6_schedule_wtp: String(norm.q6_schedule_wtp || ''),
          q7_ai_pest_intent: String(norm.q7_ai_pest_intent || ''),
          q8_bundle_wtp: String(norm.q8_bundle_wtp || ''),
          q9_commerce_intent: String(norm.q9_commerce_intent || ''),
          answers_json: norm.answers_json,
          submitted_at: String(norm.submitted_at || getKstNowStr()),
        };
      };

      const baseSurveys = snap.surveys || { forms: [], responses: [] };
      let forms: any[] = [];
      let responses: any[] = [];
      try {
        const rawForms = localStorage.getItem(FORMS_KEY);
        const parsedForms = rawForms ? JSON.parse(rawForms) : null;
        forms = (
          Array.isArray(parsedForms) && parsedForms.length > 0
            ? parsedForms
            : Array.isArray(baseSurveys.forms)
            ? [...baseSurveys.forms]
            : []
        ).map(normalizeFormItem);
      } catch {
        forms = (Array.isArray(baseSurveys.forms) ? [...baseSurveys.forms] : []).map(normalizeFormItem);
      }
      try {
        const rawResps = localStorage.getItem(RESPS_KEY);
        const parsedResps = rawResps ? JSON.parse(rawResps) : null;
        if (Array.isArray(parsedResps)) {
          const baseList = Array.isArray(baseSurveys.responses) ? baseSurveys.responses : [];
          const seen = new Set<string>();
          responses = [];
          for (const item of [...parsedResps, ...baseList]) {
            const id = String(item?.response_id || '');
            if (id && !seen.has(id)) {
              seen.add(id);
              responses.push(normalizeRespItem(item));
            }
          }
        } else {
          responses = (Array.isArray(baseSurveys.responses) ? [...baseSurveys.responses] : []).map(
            normalizeRespItem
          );
        }
      } catch {
        responses = (Array.isArray(baseSurveys.responses) ? [...baseSurveys.responses] : []).map(
          normalizeRespItem
        );
      }

      if (p === '/api/surveys/save') {
        try {
          const body = parseBody(init);
          const surveyId = String(body.survey_id || 'SURV-HANFARM-2026').trim();
          const nowStr = getKstNowStr();
          const idx = forms.findIndex((f) => f.survey_id === surveyId);
          const nextForm = normalizeFormItem({
            ...(idx >= 0 ? forms[idx] : {}),
            ...body,
            survey_id: surveyId,
            is_active: body.is_active === undefined ? 1 : Number(body.is_active) ? 1 : 0,
            updated_at: nowStr,
            questions: Array.isArray(body.questions) ? body.questions : idx >= 0 ? forms[idx].questions : [],
          });
          if (idx >= 0) {
            forms[idx] = nextForm;
          } else {
            forms.unshift(nextForm);
          }
          localStorage.setItem(FORMS_KEY, JSON.stringify(forms));
          if (snap.surveys) {
            snap.surveys.forms = forms;
            snap.surveys.activeSurvey = nextForm;
          }
          const synced = await sbUpsert('survey_form', toSupabaseFormRow(nextForm), 'survey_id');
          return jsonResponse({ ok: true, synced, survey_id: surveyId, survey: nextForm });
        } catch {
          return jsonResponse({ ok: false }, 500);
        }
      }

      if (p === '/api/surveys/delete') {
        try {
          const body = parseBody(init);
          const targetId = String(body.survey_id || '').trim();
          forms = forms.filter((f) => f.survey_id !== targetId);
          responses = responses.filter((r) => r.survey_id !== targetId);
          localStorage.setItem(FORMS_KEY, JSON.stringify(forms));
          localStorage.setItem(RESPS_KEY, JSON.stringify(responses));
          if (targetId) {
            await sbDelete('survey_response', `survey_id=eq.${encodeURIComponent(targetId)}`);
            await sbDelete('survey_form', `survey_id=eq.${encodeURIComponent(targetId)}`);
          }
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true });
      }

      if (p === '/api/surveys/submit') {
        const nextSeq = responses.length + 1;
        const todayYmd = getKstNowStr().slice(0, 10).replace(/-/g, '');
        let respId = `RESP-${todayYmd}-${String(nextSeq).padStart(3, '0')}`;
        let synced = false;
        try {
          const body = parseBody(init);
          if (body.response_id) respId = String(body.response_id).trim();
          const surveyId = String(body.survey_id || 'SURV-HANFARM-2026').trim();
          const nowStr = getKstNowStr();
          const newResp = normalizeRespItem({
            response_id: respId,
            survey_id: surveyId,
            respondent_name: String(body.respondent_name || '익명 농업인').trim() || '익명 농업인',
            respondent_region: String(body.respondent_region || '').trim(),
            respondent_contact: String(body.respondent_contact || '').trim(),
            q1_age: body.q1_age || '',
            q2_scale: body.q2_scale || '',
            q3_crops: Array.isArray(body.q3_crops) ? body.q3_crops : [],
            q3_other_text: body.q3_other_text || '',
            q4_difficulty: body.q4_difficulty || '',
            q5_schedule_intent: body.q5_schedule_intent || '',
            q6_schedule_wtp: body.q6_schedule_wtp || '',
            q7_ai_pest_intent: body.q7_ai_pest_intent || '',
            q8_bundle_wtp: body.q8_bundle_wtp || '',
            q9_commerce_intent: body.q9_commerce_intent || '',
            answers_map: body.answers_map || {},
            submitted_at: nowStr,
          });
          responses = [newResp, ...responses.filter((r) => r.response_id !== respId)];
          localStorage.setItem(RESPS_KEY, JSON.stringify(responses));
          if (snap.surveys) {
            snap.surveys.responses = responses;
          }
          synced = await sbUpsert('survey_response', toSupabaseRespRow(newResp), 'response_id');
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true, synced, response_id: respId });
      }

      if (p === '/api/surveys/response/delete') {
        try {
          const body = parseBody(init);
          const targetRespId = String(body.response_id || '').trim();
          responses = responses.filter((r) => r.response_id !== targetRespId);
          localStorage.setItem(RESPS_KEY, JSON.stringify(responses));
          if (snap.surveys) {
            snap.surveys.responses = responses;
          }
          if (targetRespId) {
            await sbDelete('survey_response', `response_id=eq.${encodeURIComponent(targetRespId)}`);
          }
        } catch {
          // ignore
        }
        return jsonResponse({ ok: true });
      }

      // GET 요청 (/api/surveys 또는 /api/surveys/public) 시 Supabase 클라우드 DB를 100% 단일 진실 공급원(Single Source of Truth)으로 사용
      try {
        const [remoteFormsRaw, remoteRespsRaw] = await Promise.all([
          sbSelect('survey_form', 'select=*&order=updated_at.desc'),
          sbSelect('survey_response', 'select=*&order=submitted_at.desc'),
        ]);
        if (Array.isArray(remoteFormsRaw) && remoteFormsRaw.length > 0) {
          forms = remoteFormsRaw.map(normalizeFormItem);
          localStorage.setItem(FORMS_KEY, JSON.stringify(forms));
          if (snap.surveys) {
            snap.surveys.forms = forms;
            snap.surveys.activeSurvey = forms[0];
          }
        }
        if (Array.isArray(remoteRespsRaw)) {
          responses = remoteRespsRaw.map(normalizeRespItem);
          localStorage.setItem(RESPS_KEY, JSON.stringify(responses));
          if (snap.surveys) {
            snap.surveys.responses = responses;
          }
        }
      } catch {
        // ignore network errors and fall back to localStorage only when offline
      }

      if (p === '/api/surveys/public') {
        const surveyId = u.searchParams.get('survey_id') || 'SURV-HANFARM-2026';
        const found =
          forms.find((f) => f.survey_id === surveyId) ||
          forms[0] ||
          baseSurveys.activeSurvey || {
            survey_id: surveyId,
            title: '한팜 맞춤형 재배관리 서비스 수요조사',
            is_active: 1,
          };
        const totalParticipants = responses.filter(
          (r) => (r.survey_id || 'SURV-HANFARM-2026') === (found.survey_id || surveyId)
        ).length;
        return jsonResponse({
          ok: true,
          survey: {
            ...found,
            total_participants: totalParticipants,
          },
        });
      }

      // GET /api/surveys
      const surveyId = u.searchParams.get('survey_id') || '';
      const ageFilter = (u.searchParams.get('age') || 'ALL').trim();
      const scaleFilter = (u.searchParams.get('scale') || 'ALL').trim();
      const kw = (u.searchParams.get('q') || '').trim().toLowerCase();

      const activeSurvey =
        (surveyId && forms.find((f) => f.survey_id === surveyId)) ||
        forms[0] ||
        baseSurveys.activeSurvey ||
        null;
      const targetSurveyId = activeSurvey?.survey_id || 'SURV-HANFARM-2026';
      const allSurveyResponses = responses.filter(
        (r) => !r.survey_id || r.survey_id === targetSurveyId
      );

      const filteredResponses = allSurveyResponses.filter((r) => {
        if (ageFilter && ageFilter !== 'ALL' && r.q1_age !== ageFilter) return false;
        if (scaleFilter && scaleFilter !== 'ALL' && r.q2_scale !== scaleFilter) return false;
        if (kw) {
          const hay = [
            r.response_id,
            r.respondent_name,
            r.respondent_region,
            r.respondent_contact,
            r.q1_age,
            r.q2_scale,
            ...(Array.isArray(r.q3_crops) ? r.q3_crops : []),
            r.q3_other_text,
            r.q4_difficulty,
            r.q5_schedule_intent,
            r.q6_schedule_wtp,
            r.q7_ai_pest_intent,
            r.q8_bundle_wtp,
            r.q9_commerce_intent,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });

      const totalCount = allSurveyResponses.length;
      const questionsList: any[] = Array.isArray(activeSurvey?.questions)
        ? activeSurvey.questions
        : [];
      const questionStats = questionsList.map((qDef: any) => {
        const optionCounts = (qDef.options || []).map((opt: string) => {
          let cnt = 0;
          for (const r of allSurveyResponses) {
            const customVal = r.answers_map?.[qDef.id];
            if (Array.isArray(customVal) && customVal.includes(opt)) cnt++;
            else if (typeof customVal === 'string' && customVal === opt) cnt++;
            else if (qDef.id === 'q1' && r.q1_age === opt) cnt++;
            else if (qDef.id === 'q2' && r.q2_scale === opt) cnt++;
            else if (qDef.id === 'q3' && Array.isArray(r.q3_crops) && r.q3_crops.includes(opt)) cnt++;
            else if (qDef.id === 'q4' && r.q4_difficulty === opt) cnt++;
            else if (qDef.id === 'q5' && r.q5_schedule_intent === opt) cnt++;
            else if (qDef.id === 'q6' && r.q6_schedule_wtp === opt) cnt++;
            else if (qDef.id === 'q7' && r.q7_ai_pest_intent === opt) cnt++;
            else if (qDef.id === 'q8' && r.q8_bundle_wtp === opt) cnt++;
            else if (qDef.id === 'q9' && r.q9_commerce_intent === opt) cnt++;
          }
          const pct = totalCount > 0 ? Number(((cnt / totalCount) * 100).toFixed(1)) : 0;
          return { option: opt, count: cnt, pct };
        });
        const otherInputs =
          qDef.id === 'q3'
            ? allSurveyResponses
                .filter((r) => r.q3_other_text && String(r.q3_other_text).trim().length > 0)
                .map((r) => ({
                  response_id: r.response_id,
                  respondent_name: r.respondent_name,
                  text: r.q3_other_text,
                  submitted_at: r.submitted_at,
                }))
            : [];
        return {
          ...qDef,
          optionCounts,
          otherInputs,
        };
      });

      const positiveScheduleCount = allSurveyResponses.filter(
        (r) =>
          String(r.q5_schedule_intent).includes('반드시 이용') ||
          String(r.q5_schedule_intent).includes('이용할 의향 있음')
      ).length;
      const positiveAiPestCount = allSurveyResponses.filter(
        (r) =>
          String(r.q7_ai_pest_intent).includes('반드시 이용') ||
          String(r.q7_ai_pest_intent).includes('이용할 의향 있음')
      ).length;
      const paidBundleCount = allSurveyResponses.filter(
        (r) => r.q8_bundle_wtp && !String(r.q8_bundle_wtp).includes('무료일 때만 이용')
      ).length;
      const positiveCommerceCount = allSurveyResponses.filter(
        (r) =>
          String(r.q9_commerce_intent).includes('적극 이용') ||
          String(r.q9_commerce_intent).includes('필요할 때 이용')
      ).length;

      const formsWithCounts = forms.map((f) => {
        const fResps = responses.filter(
          (r) => (r.survey_id || 'SURV-HANFARM-2026') === f.survey_id
        );
        return {
          ...f,
          response_count: fResps.length,
          last_response_at: fResps[0]?.submitted_at || f.last_response_at || f.updated_at || '-',
        };
      });

      return jsonResponse({
        ...baseSurveys,
        ok: true,
        forms: formsWithCounts,
        activeSurvey: formsWithCounts.find((f) => f.survey_id === targetSurveyId) || activeSurvey,
        responses: filteredResponses,
        totalResponses: totalCount,
        filteredCount: filteredResponses.length,
        questionStats,
        kpi: {
          totalResponses: totalCount,
          positiveSchedulePct:
            totalCount > 0 ? Number(((positiveScheduleCount / totalCount) * 100).toFixed(1)) : 0,
          positiveAiPestPct:
            totalCount > 0 ? Number(((positiveAiPestCount / totalCount) * 100).toFixed(1)) : 0,
          paidBundlePct:
            totalCount > 0 ? Number(((paidBundleCount / totalCount) * 100).toFixed(1)) : 0,
          positiveCommercePct:
            totalCount > 0 ? Number(((positiveCommerceCount / totalCount) * 100).toFixed(1)) : 0,
        },
      });
    }

    // 7. 구매의향서 관리 API (Supabase purchase_intent_config / purchase_intent_entry 양방향 실시간 동기화)
    const INTENT_TPL_KEY = 'hanfarm_purchase_intent_template_v1';
    const INTENT_ENTRIES_KEY = 'hanfarm_purchase_intents_v1';
    const INTENT_DELETED_KEY = 'hanfarm_purchase_intents_deleted_v1';

    const normalizeIntentEntry = (raw: any) => {
      if (!raw || typeof raw !== 'object') return raw;
      let desiredServices = Array.isArray(raw.desired_services) ? raw.desired_services : [];
      if (
        desiredServices.length === 0 &&
        typeof raw.desired_services_json === 'string' &&
        raw.desired_services_json.trim()
      ) {
        try {
          const parsed = JSON.parse(raw.desired_services_json);
          if (Array.isArray(parsed)) desiredServices = parsed;
        } catch {
          // ignore
        }
      }
      let finalIntents = Array.isArray(raw.final_intents) ? raw.final_intents : [];
      if (
        finalIntents.length === 0 &&
        typeof raw.final_intents_json === 'string' &&
        raw.final_intents_json.trim()
      ) {
        try {
          const parsed = JSON.parse(raw.final_intents_json);
          if (Array.isArray(parsed)) finalIntents = parsed;
        } catch {
          // ignore
        }
      }
      return {
        intent_id: String(raw.intent_id || '').trim(),
        applicant_name: String(raw.applicant_name || '').trim(),
        contact: String(raw.contact || '').trim(),
        main_crops: String(raw.main_crops || '').trim(),
        desired_services: desiredServices,
        monthly_wtp: String(raw.monthly_wtp || '월 10,000원').trim(),
        final_intents: finalIntents,
        written_date: String(raw.written_date || '2026-11-09').trim(),
        agreed_final: raw.agreed_final === false || raw.agreed_final === 0 ? false : true,
        agreed_privacy: raw.agreed_privacy === false || raw.agreed_privacy === 0 ? false : true,
        created_at: String(raw.created_at || getKstNowStr().slice(0, 16)).trim(),
        _synced_to_sb: Boolean(raw._synced_to_sb),
      };
    };

    const toSupabaseIntentEntryRow = (entry: any) => {
      const norm = normalizeIntentEntry(entry);
      return {
        intent_id: norm.intent_id,
        applicant_name: norm.applicant_name,
        contact: norm.contact,
        main_crops: norm.main_crops,
        desired_services_json: JSON.stringify(norm.desired_services || []),
        monthly_wtp: norm.monthly_wtp,
        final_intents_json: JSON.stringify(norm.final_intents || []),
        written_date: norm.written_date,
        agreed_final: norm.agreed_final ? 1 : 0,
        agreed_privacy: norm.agreed_privacy ? 1 : 0,
        created_at: norm.created_at,
      };
    };

    if (p === '/api/purchase-intents') {
      let template: any = null;
      let entries: any[] | null = null;
      try {
        const rawTpl = localStorage.getItem(INTENT_TPL_KEY);
        if (rawTpl) template = JSON.parse(rawTpl);
      } catch {
        // ignore
      }
      try {
        const rawEntries = localStorage.getItem(INTENT_ENTRIES_KEY);
        if (rawEntries) {
          const parsed = JSON.parse(rawEntries);
          if (Array.isArray(parsed)) entries = parsed.map(normalizeIntentEntry);
        }
      } catch {
        // ignore
      }

      // Supabase purchase_intent_config / purchase_intent_entry를 100% 단일 진실 공급원(Single Source of Truth)으로 사용
      try {
        const [remoteCfgRows, remoteEntryRows] = await Promise.all([
          sbSelect('purchase_intent_config', 'select=*&config_id=eq.DEFAULT'),
          sbSelect('purchase_intent_entry', 'select=*&order=intent_id.desc'),
        ]);

        if (Array.isArray(remoteCfgRows) && remoteCfgRows.length > 0) {
          const cfgRow = remoteCfgRows[0];
          let remoteTpl: any = null;
          try {
            remoteTpl = cfgRow?.template_json ? JSON.parse(cfgRow.template_json) : null;
          } catch {
            remoteTpl = null;
          }
          const remoteUpdatedAt = String(cfgRow?.updated_at || '2026-11-09 22:28:31');
          if (remoteTpl) {
            const { updated_at, _synced_to_sb, ...rest } = remoteTpl;
            const syncedRemote = { ...rest, updated_at: remoteUpdatedAt, _synced_to_sb: true };
            template = syncedRemote;
            localStorage.setItem(INTENT_TPL_KEY, JSON.stringify(syncedRemote));
          }
        } else if (template) {
          const nowStr = String(template.updated_at || getKstNowStr());
          const { _synced_to_sb, ...cleanTpl } = template;
          await sbUpsert(
            'purchase_intent_config',
            {
              config_id: 'DEFAULT',
              template_json: JSON.stringify(cleanTpl),
              updated_at: nowStr,
            },
            'config_id'
          );
          template = { ...cleanTpl, updated_at: nowStr, _synced_to_sb: true };
          localStorage.setItem(INTENT_TPL_KEY, JSON.stringify(template));
        }

        if (Array.isArray(remoteEntryRows)) {
          entries = remoteEntryRows
            .map((rr) => normalizeIntentEntry({ ...rr, _synced_to_sb: true }))
            .filter((norm) => Boolean(norm?.intent_id))
            .sort((a, b) => String(b.intent_id || '').localeCompare(String(a.intent_id || '')));
          localStorage.setItem(INTENT_ENTRIES_KEY, JSON.stringify(entries));
        }
      } catch {
        // ignore network errors and fall back to localStorage only when offline
      }

      return jsonResponse({ ok: true, template, entries });
    }

    if (p === '/api/purchase-intents/template') {
      try {
        const body = parseBody(init);
        const rawTpl = body.template || body;
        const { _synced_to_sb, ...cleanTpl } = rawTpl || {};
        const nowStr = getKstNowStr();
        const savedTpl = { ...cleanTpl, updated_at: nowStr, _synced_to_sb: true };
        localStorage.setItem(INTENT_TPL_KEY, JSON.stringify(savedTpl));
        const synced = await sbUpsert(
          'purchase_intent_config',
          {
            config_id: 'DEFAULT',
            template_json: JSON.stringify({ ...cleanTpl, updated_at: nowStr }),
            updated_at: nowStr,
          },
          'config_id'
        );
        return jsonResponse({ ok: true, synced, template: savedTpl, updatedAt: nowStr });
      } catch {
        return jsonResponse({ ok: false }, 500);
      }
    }

    if (p === '/api/purchase-intents/entry') {
      try {
        const body = parseBody(init);
        const normEntry = {
          ...normalizeIntentEntry({
            ...body,
            intent_id: body.intent_id || `LOI-2026-${Date.now().toString().slice(-4)}`,
          }),
          _synced_to_sb: true,
        };
        const rawEntries = localStorage.getItem(INTENT_ENTRIES_KEY);
        const list: any[] = rawEntries ? JSON.parse(rawEntries) : [];
        const idx = list.findIndex((x) => x.intent_id === normEntry.intent_id);
        if (idx >= 0) list[idx] = { ...list[idx], ...normEntry };
        else list.unshift(normEntry);
        localStorage.setItem(INTENT_ENTRIES_KEY, JSON.stringify(list));
        try {
          const rawDeleted = localStorage.getItem(INTENT_DELETED_KEY);
          if (rawDeleted) {
            const delList: string[] = JSON.parse(rawDeleted);
            localStorage.setItem(
              INTENT_DELETED_KEY,
              JSON.stringify(delList.filter((id) => id !== normEntry.intent_id))
            );
          }
        } catch {
          // ignore
        }
        const synced = await sbUpsert(
          'purchase_intent_entry',
          toSupabaseIntentEntryRow(normEntry),
          'intent_id'
        );
        return jsonResponse({ ok: true, synced, intent_id: normEntry.intent_id, entry: normEntry });
      } catch {
        return jsonResponse({ ok: false }, 500);
      }
    }

    if (p === '/api/purchase-intents/entry/delete') {
      try {
        const { intent_id } = parseBody(init);
        const targetId = String(intent_id || '').trim();
        const rawEntries = localStorage.getItem(INTENT_ENTRIES_KEY);
        const list: any[] = rawEntries ? JSON.parse(rawEntries) : [];
        localStorage.setItem(
          INTENT_ENTRIES_KEY,
          JSON.stringify(list.filter((x) => x.intent_id !== targetId))
        );
        if (targetId) {
          try {
            const rawDeleted = localStorage.getItem(INTENT_DELETED_KEY);
            const delList: string[] = rawDeleted ? JSON.parse(rawDeleted) : [];
            if (!delList.includes(targetId)) {
              delList.push(targetId);
              localStorage.setItem(INTENT_DELETED_KEY, JSON.stringify(delList));
            }
          } catch {
            // ignore
          }
          await sbDelete('purchase_intent_entry', `intent_id=eq.${encodeURIComponent(targetId)}`);
        }
      } catch {
        // ignore
      }
      return jsonResponse({ ok: true });
    }

    // 7-B. 캘린더(영농일지) 사용자 직접 등록 일정 CRUD API (Supabase 전용 테이블 + member_ui_sync_state + localStorage 다중 동기화)
    if (p === '/api/farm-journal/events' || p.startsWith('/api/farm-journal/events/')) {
      const FJ_STORAGE_KEY = 'hanfarm_farm_journal_events_v1';
      const loadLocalFj = (): any[] => {
        try {
          const raw = localStorage.getItem(FJ_STORAGE_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      };
      const saveLocalFj = (list: any[]) => {
        try {
          localStorage.setItem(FJ_STORAGE_KEY, JSON.stringify(list));
        } catch {
          // ignore
        }
      };
      const mergeFjByUpdatedAt = (baseList: any[], incoming: any[]): any[] => {
        const map = new Map<string, any>();
        for (const item of baseList) {
          if (item?.event_id) map.set(String(item.event_id), item);
        }
        for (const item of incoming) {
          if (!item?.event_id) continue;
          const id = String(item.event_id);
          const prev = map.get(id);
          if (!prev || String(item.updated_at || '') >= String(prev.updated_at || '')) {
            map.set(id, {
              ...prev,
              ...item,
              photo_url:
                item.photo_url !== undefined && item.photo_url !== ''
                  ? item.photo_url
                  : prev?.photo_url || '',
            });
          }
        }
        return Array.from(map.values());
      };
      const syncEmailEventsToCloud = async (emailVal: string, allList: any[], singleRecord?: any) => {
        const emailLower = emailVal.toLowerCase();
        const emailItems = allList.filter(
          (x) => String(x?.email || '').toLowerCase() === emailLower
        );
        const nowStr = getKstNowStr();
        if (singleRecord) {
          await sbUpsert('member_farm_journal_event', [singleRecord], 'event_id');
        }
        // member_ui_sync_state 백업 동기화 (원격 기기 간 100% 동기화 보장)
        const compactForSync = emailItems.map((it) => ({
          ...it,
          photo_url:
            it.photo_url && String(it.photo_url).length <= 180000 ? it.photo_url : '',
          has_photo: Boolean(it.has_photo || it.photo_url || it.photo_name),
        }));
        const scopedKey = `${emailLower}::farm_journal_events_v1`;
        await sbUpsert(
          'member_ui_sync_state',
          [
            {
              state_key: scopedKey,
              member_email: emailVal,
              state_json: JSON.stringify(compactForSync),
              updated_at: nowStr,
            },
          ],
          'state_key'
        );
      };

      // 1) GET 목록 조회
      if (p === '/api/farm-journal/events' && method === 'GET') {
        const email = (u.searchParams.get('email') || 'CloudBae@naver.com').trim();
        const emailLower = email.toLowerCase();
        const ym = (u.searchParams.get('ym') || '').trim();
        const fetchAll = u.searchParams.get('all') === '1' || !/^\d{4}-\d{2}$/.test(ym);

        let allList = loadLocalFj();
        try {
          const [tableRows, syncRows] = await Promise.all([
            sbSelect(
              'member_farm_journal_event',
              `email=ilike.${encodeURIComponent(email)}&select=*`
            ),
            sbSelect(
              'member_ui_sync_state',
              `state_key=eq.${encodeURIComponent(`${emailLower}::farm_journal_events_v1`)}&select=state_json`
            ),
          ]);
          if (Array.isArray(syncRows) && syncRows.length > 0 && syncRows[0]?.state_json) {
            try {
              const parsedSync = JSON.parse(String(syncRows[0].state_json));
              if (Array.isArray(parsedSync)) {
                allList = mergeFjByUpdatedAt(allList, parsedSync);
              }
            } catch {
              // ignore
            }
          }
          if (Array.isArray(tableRows) && tableRows.length > 0) {
            allList = mergeFjByUpdatedAt(allList, tableRows);
          }
          saveLocalFj(allList);
        } catch {
          // ignore network errors
        }

        let filtered = allList.filter(
          (r) =>
            String(r?.email || '').toLowerCase() === emailLower &&
            Number(r?.is_deleted || 0) === 0
        );
        if (!fetchAll) {
          const [yy, mm] = ym.split('-').map(Number);
          const lastDay = new Date(yy, mm, 0).getDate();
          const monthStart = `${ym}-01`;
          const monthEnd = `${ym}-${String(lastDay).padStart(2, '0')}`;
          filtered = filtered.filter((r) => {
            const sd = String(r.start_date || '');
            const ed = r.end_date && String(r.end_date) >= sd ? String(r.end_date) : sd;
            return sd <= monthEnd && ed >= monthStart;
          });
        }
        filtered.sort((a, b) =>
          String(a.start_date || '').localeCompare(String(b.start_date || '')) ||
          String(a.event_time || '').localeCompare(String(b.event_time || ''))
        );

        const events = filtered.map((r) => {
          const { photo_url, ...rest } = r;
          return {
            ...rest,
            has_photo: Boolean(r.has_photo || photo_url || r.photo_name),
          };
        });
        return jsonResponse({ ok: true, email, ym: fetchAll ? 'ALL' : ym, events });
      }

      // 2) GET 단건 상세 조회
      if (p.startsWith('/api/farm-journal/events/') && method === 'GET') {
        const eventId = decodeURIComponent(p.replace('/api/farm-journal/events/', '').trim());
        const allList = loadLocalFj();
        let found = allList.find(
          (r) => String(r?.event_id) === eventId && Number(r?.is_deleted || 0) === 0
        );
        if (!found || (!found.photo_url && found.photo_name)) {
          const remoteRows = await sbSelect(
            'member_farm_journal_event',
            `event_id=eq.${encodeURIComponent(eventId)}&select=*`
          );
          if (
            Array.isArray(remoteRows) &&
            remoteRows.length > 0 &&
            Number(remoteRows[0]?.is_deleted || 0) === 0
          ) {
            found = { ...found, ...remoteRows[0] };
          }
        }
        if (!found) {
          return jsonResponse({ ok: false, error: '일정을 찾을 수 없습니다.' }, 404);
        }
        return jsonResponse({
          ok: true,
          event: {
            ...found,
            has_photo: Boolean(found.photo_url || found.photo_name || found.has_photo),
          },
        });
      }

      // 3) POST 신규 일정 추가
      if (p === '/api/farm-journal/events' && method === 'POST') {
        const body = parseBody(init);
        const email = String(body.email || 'CloudBae@naver.com').trim();
        const title = String(body.title || '').trim();
        const startDate = String(body.start_date || '').trim();
        if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
          return jsonResponse(
            { ok: false, error: '일정명과 시작일(YYYY-MM-DD)은 필수입니다.' },
            400
          );
        }
        const rawEndDate = String(body.end_date || '').trim();
        const endDate =
          /^\d{4}-\d{2}-\d{2}$/.test(rawEndDate) && rawEndDate >= startDate ? rawEndDate : '';
        const nowStr = getKstNowStr();
        const eventId = String(
          body.event_id ||
            `FJ-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
        );
        const record = {
          event_id: eventId,
          email,
          title,
          event_category: body.event_category === 'CROP_WORK' ? 'CROP_WORK' : 'GENERAL',
          related_request_no: String(body.related_request_no || '').trim(),
          related_crop_name_snapshot: String(body.related_crop_name_snapshot || '').trim(),
          related_farmland_snapshot: String(body.related_farmland_snapshot || '').trim(),
          start_date: startDate,
          end_date: endDate,
          event_time: String(body.event_time || '').trim(),
          alarm_option: String(body.alarm_option || 'NONE').trim(),
          status: body.status === 'DONE' ? 'DONE' : 'PLANNED',
          memo: String(body.memo || '').trim(),
          photo_url: String(body.photo_url || ''),
          photo_name: String(body.photo_name || '').trim(),
          extra_meta_json:
            typeof body.extra_meta_json === 'string'
              ? body.extra_meta_json
              : JSON.stringify(body.extra_meta_json || {}),
          is_deleted: 0,
          deleted_at: '',
          created_at: nowStr,
          updated_at: nowStr,
        };
        const allList = loadLocalFj().filter((x) => String(x?.event_id) !== eventId);
        allList.unshift(record);
        saveLocalFj(allList);
        await syncEmailEventsToCloud(email, allList, record);
        return jsonResponse({
          ok: true,
          event: {
            ...record,
            has_photo: Boolean(record.photo_url || record.photo_name),
          },
        });
      }

      // 4) PUT 일정 수정 및 완료 토글
      if (p.startsWith('/api/farm-journal/events/') && method === 'PUT') {
        const eventId = decodeURIComponent(p.replace('/api/farm-journal/events/', '').trim());
        const allList = loadLocalFj();
        const idx = allList.findIndex(
          (r) => String(r?.event_id) === eventId && Number(r?.is_deleted || 0) === 0
        );
        if (idx < 0) {
          return jsonResponse({ ok: false, error: '수정할 일정을 찾을 수 없습니다.' }, 404);
        }
        const existing = allList[idx];
        const body = parseBody(init);
        const nowStr = getKstNowStr();
        const startDate =
          body.start_date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(String(body.start_date))
            ? String(body.start_date)
            : String(existing.start_date);
        const rawEndDate =
          body.end_date !== undefined
            ? String(body.end_date || '').trim()
            : String(existing.end_date || '');
        const endDate =
          /^\d{4}-\d{2}-\d{2}$/.test(rawEndDate) && rawEndDate >= startDate ? rawEndDate : '';

        const updated = {
          ...existing,
          title: body.title !== undefined ? String(body.title).trim() || existing.title : existing.title,
          event_category:
            body.event_category !== undefined
              ? body.event_category === 'CROP_WORK'
                ? 'CROP_WORK'
                : 'GENERAL'
              : existing.event_category,
          related_request_no:
            body.related_request_no !== undefined
              ? String(body.related_request_no || '').trim()
              : String(existing.related_request_no || ''),
          related_crop_name_snapshot:
            body.related_crop_name_snapshot !== undefined
              ? String(body.related_crop_name_snapshot || '').trim()
              : String(existing.related_crop_name_snapshot || ''),
          related_farmland_snapshot:
            body.related_farmland_snapshot !== undefined
              ? String(body.related_farmland_snapshot || '').trim()
              : String(existing.related_farmland_snapshot || ''),
          start_date: startDate,
          end_date: endDate,
          event_time:
            body.event_time !== undefined
              ? String(body.event_time || '').trim()
              : String(existing.event_time || ''),
          alarm_option:
            body.alarm_option !== undefined
              ? String(body.alarm_option || 'NONE').trim()
              : String(existing.alarm_option || 'NONE'),
          status:
            body.status !== undefined
              ? body.status === 'DONE'
                ? 'DONE'
                : 'PLANNED'
              : existing.status,
          memo: body.memo !== undefined ? String(body.memo || '').trim() : String(existing.memo || ''),
          photo_url: body.photo_url !== undefined ? String(body.photo_url || '') : String(existing.photo_url || ''),
          photo_name:
            body.photo_name !== undefined
              ? String(body.photo_name || '').trim()
              : String(existing.photo_name || ''),
          extra_meta_json:
            body.extra_meta_json !== undefined
              ? typeof body.extra_meta_json === 'string'
                ? body.extra_meta_json
                : JSON.stringify(body.extra_meta_json || {})
              : String(existing.extra_meta_json || '{}'),
          is_deleted: 0,
          deleted_at: '',
          updated_at: nowStr,
        };
        allList[idx] = updated;
        saveLocalFj(allList);
        await syncEmailEventsToCloud(String(updated.email || 'CloudBae@naver.com'), allList, updated);
        return jsonResponse({
          ok: true,
          event: {
            ...updated,
            has_photo: Boolean(updated.photo_url || updated.photo_name),
          },
        });
      }

      // 5) DELETE Soft Delete
      if (p.startsWith('/api/farm-journal/events/') && method === 'DELETE') {
        const eventId = decodeURIComponent(p.replace('/api/farm-journal/events/', '').trim());
        const allList = loadLocalFj();
        const idx = allList.findIndex((r) => String(r?.event_id) === eventId);
        if (idx < 0) {
          return jsonResponse({ ok: false, error: '삭제할 일정을 찾을 수 없습니다.' }, 404);
        }
        const nowStr = getKstNowStr();
        const deletedRecord = {
          ...allList[idx],
          is_deleted: 1,
          deleted_at: nowStr,
          updated_at: nowStr,
        };
        allList[idx] = deletedRecord;
        saveLocalFj(allList);
        await syncEmailEventsToCloud(
          String(deletedRecord.email || 'CloudBae@naver.com'),
          allList,
          deletedRecord
        );
        return jsonResponse({ ok: true, event_id: eventId, deleted_at: nowStr });
      }
    }

    // 8. 기후 및 토양 API
    if (p === '/api/climate/dongs') return jsonResponse(snap.climateDongs || { dongs: [] });
    if (p === '/api/climate/daily') return jsonResponse(snap.climateDaily || { items: [] });
    if (p === '/api/climate-future/env-status') return jsonResponse(snap.climateFutureEnv || {});
    if (p === '/api/climate-future/daily') return jsonResponse(snap.climateFutureDaily || { items: [] });
    if (p === '/api/soil-surveys/env-status') return jsonResponse(snap.soilEnv || {});
    if (p === '/api/soil-surveys') return jsonResponse(snap.soilSurveys || { items: [] });

    return jsonResponse({ ok: true });
  };

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!rawUrl.startsWith('/api/')) {
      return origFetch(input, init);
    }

    if (isStaticHost) {
      return handleStaticApi(rawUrl, init);
    }

    try {
      const res = await origFetch(input, init);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        return res;
      }
      if (res.status >= 400 && ct.includes('application/json')) {
        return res;
      }
      return handleStaticApi(rawUrl, init);
    } catch {
      return handleStaticApi(rawUrl, init);
    }
  };

  function rewriteStaticAssets() {
    const base = getBasePath();
    document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
      const rawSrc = img.getAttribute('src') || '';
      if (base && rawSrc.startsWith('/images/')) {
        img.setAttribute('src', `${base}${rawSrc}`);
      } else if (rawSrc.startsWith('/api/agro-materials/image/')) {
        const parts = rawSrc.split('/');
        const id = decodeURIComponent(parts[4] || 'FERT-PRD-01');
        const slot = (parts[5] || 'thumb').split('?')[0];
        const key = `${id}-${slot}`;
        const mapped = cachedImageMap[key] || `${key}.svg`;
        img.setAttribute('src', `${base}/static-api/images/${mapped}`);
      }
    });
    if (base) {
      document.querySelectorAll<HTMLAnchorElement>('a').forEach((a) => {
        const rawHref = a.getAttribute('href') || '';
        if (rawHref.startsWith('/docs/')) {
          a.setAttribute('href', `${base}${rawHref}`);
        }
      });
    }
  }

  if (isStaticHost) {
    void getSnapshot();
    const observer = new MutationObserver(() => rewriteStaticAssets());
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
