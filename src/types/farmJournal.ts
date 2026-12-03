export type FarmJournalEventSource = 'CROP_SCHEDULE' | 'CUSTOM_JOURNAL';

export type FarmJournalEventCategory = 'CROP_WORK' | 'GENERAL';

export type FarmJournalAlarmOption = 'NONE' | 'SAME_DAY_08' | 'BEFORE_1D' | 'BEFORE_3D';

export type FarmJournalComputedStatus = 'DONE' | 'OVERDUE' | 'PLANNED';

export interface CustomEventExtraMeta {
  is_all_day?: boolean;
  end_time?: string; // HH:mm
  location?: string;
  color_hex?: string;
}

export interface CustomFarmJournalEventRecord {
  event_id: string;
  email: string;
  title: string;
  event_category: FarmJournalEventCategory;
  related_request_no: string;
  related_crop_name_snapshot: string;
  related_farmland_snapshot: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD or ''
  event_time: string; // HH:mm or ''
  alarm_option: FarmJournalAlarmOption | string;
  status: 'PLANNED' | 'DONE';
  memo: string;
  photo_url?: string;
  photo_name?: string;
  has_photo?: boolean;
  extra_meta_json?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FarmJournalCropOption {
  request_no: string;
  cropName: string; // 예: 배추, 오이, 마늘
  cultivarName: string; // 예: 황금배추
  farmlandTitle: string; // 예: 하우스 1동, 충주시 봉방동
  addressShort: string;
  areaLabel: string;
}

export interface FarmJournalUnifiedEvent {
  id: string;
  source: FarmJournalEventSource;
  eventCategory: FarmJournalEventCategory;
  title: string;
  cropFilterKey: string; // 예: '배추' | '오이' | '마늘' | '기타'
  cropLabel: string; // 배지 표시명 (예: '배추', '마늘', '기타')
  subLocationLabel?: string; // 보조 라벨 (예: '하우스 1동 · 황금배추')
  relatedRequestNo?: string;
  scheduleItemId?: string;
  stageGroupName?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isMultiDay: boolean;
  isAllDay?: boolean;
  eventTime?: string; // 시작 시간 HH:mm
  endTime?: string; // 종료 시간 HH:mm
  location?: string; // 장소
  alarmOption?: string;
  status: FarmJournalComputedStatus;
  rawStatus: 'PLANNED' | 'DONE';
  memo?: string;
  hasPhoto?: boolean;
  hasWorkLog?: boolean;
  materialSummary?: string;
  colorHex: string;
  softBgHex: string;
  customRecord?: CustomFarmJournalEventRecord;
}

export interface FarmJournalDayWeather {
  ymd: string;
  avgTemp?: number;
  minTemp?: number;
  maxTemp?: number;
  rainMm?: number;
  summary: string;
}

export interface CropColorTheme {
  key: string;
  hex: string;
  softBg: string;
}

// 첨부 이미지 2 (일정 추가) 6색 원형 컬러 피커
export const CALENDAR_PICKER_COLORS: Array<{ hex: string; softBg: string; label: string }> = [
  { hex: '#0E712F', softBg: '#EDF7F0', label: '초록' },
  { hex: '#1D56DB', softBg: '#EFF5FF', label: '파랑' },
  { hex: '#7C3AED', softBg: '#F5F0FF', label: '보라' },
  { hex: '#F59E0B', softBg: '#FFF8EB', label: '주황' },
  { hex: '#F472B6', softBg: '#FDF2F8', label: '핑크' },
  { hex: '#9CA3AF', softBg: '#F3F4F6', label: '회색' },
];

const FIXED_CROP_COLOR_MAP: Record<string, { hex: string; softBg: string }> = {
  기타: { hex: '#F59E0B', softBg: '#FFF8EB' },
  배추: { hex: '#0E712F', softBg: '#EDF7F0' },
  가을배추: { hex: '#0E712F', softBg: '#EDF7F0' },
  봄배추: { hex: '#0E712F', softBg: '#EDF7F0' },
  오이: { hex: '#1D56DB', softBg: '#EFF5FF' },
  마늘: { hex: '#7C3AED', softBg: '#F5F0FF' },
  고추: { hex: '#DC2626', softBg: '#FEF2F2' },
  양파: { hex: '#0891B2', softBg: '#ECFEFF' },
  무: { hex: '#0D9488', softBg: '#F0FDFA' },
  토마토: { hex: '#E11D48', softBg: '#FFF1F2' },
  딸기: { hex: '#F472B6', softBg: '#FDF2F8' },
  상추: { hex: '#65A30D', softBg: '#F7FEE7' },
  감자: { hex: '#B45309', softBg: '#FFFBEB' },
  고구마: { hex: '#9333EA', softBg: '#FAF5FF' },
  파: { hex: '#059669', softBg: '#ECFDF5' },
  대파: { hex: '#059669', softBg: '#ECFDF5' },
  벼: { hex: '#CA8A04', softBg: '#FEFCE8' },
};

const FALLBACK_CROP_COLORS: Array<{ hex: string; softBg: string }> = [
  { hex: '#0E712F', softBg: '#EDF7F0' },
  { hex: '#1D56DB', softBg: '#EFF5FF' },
  { hex: '#7C3AED', softBg: '#F5F0FF' },
  { hex: '#DC2626', softBg: '#FEF2F2' },
  { hex: '#0891B2', softBg: '#ECFEFF' },
  { hex: '#F472B6', softBg: '#FDF2F8' },
  { hex: '#0D9488', softBg: '#F0FDFA' },
  { hex: '#4F46E5', softBg: '#EEF2FF' },
];

export function parseCustomExtraMeta(raw?: string): CustomEventExtraMeta {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveSoftBgFromHex(hex: string): string {
  const found = CALENDAR_PICKER_COLORS.find(
    (c) => c.hex.toLowerCase() === String(hex || '').toLowerCase()
  );
  if (found) return found.softBg;
  return '#F3F6F4';
}

export function normalizeCropFilterKey(rawCropName: string | undefined | null): string {
  const s = String(rawCropName || '').trim();
  if (!s || s === '기타' || s === '해당 없음') return '기타';
  if (s.includes('배추')) return '배추';
  if (s.includes('오이')) return '오이';
  if (s.includes('마늘')) return '마늘';
  if (s.includes('고추')) return '고추';
  if (s.includes('양파')) return '양파';
  if (s.includes('토마토')) return '토마토';
  if (s.includes('딸기')) return '딸기';
  if (s.includes('상추')) return '상추';
  if (s.includes('감자')) return '감자';
  if (s.includes('고구마')) return '고구마';
  if (s.includes('대파') || s === '파') return '대파';
  if (s.includes('무')) return '무';
  return s.replace(/\s*\([^)]*\)/g, '').trim() || '기타';
}

export function resolveCropColorTheme(cropName: string | undefined | null): CropColorTheme {
  const key = normalizeCropFilterKey(cropName);
  if (FIXED_CROP_COLOR_MAP[key]) {
    return { key, ...FIXED_CROP_COLOR_MAP[key] };
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const picked = FALLBACK_CROP_COLORS[hash % FALLBACK_CROP_COLORS.length];
  return { key, ...picked };
}

export function computeJournalStatus(
  isDone: boolean,
  startDate: string,
  endDate: string,
  todayKstYmd: string
): FarmJournalComputedStatus {
  if (isDone) return 'DONE';
  const compareEnd = endDate && endDate >= startDate ? endDate : startDate;
  if (compareEnd && compareEnd < todayKstYmd) return 'OVERDUE';
  return 'PLANNED';
}

export function getKstTodayYmd(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDaysYmd(ymd: string, delta: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function getKoreanWeekdayShort(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return ['일', '월', '화', '수', '목', '금', '토'][w] || '';
}

export function formatKoreanMonthDay(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [, m, d] = ymd.split('-').map(Number);
  return `${m}월 ${d}일 (${getKoreanWeekdayShort(ymd)})`;
}

export function formatDotDateWithWeekday(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [y, m, d] = ymd.split('-');
  return `${y}. ${m}. ${d} (${getKoreanWeekdayShort(ymd)})`;
}

export function formatKoreanAmPmTime(hhmm?: string): string {
  const s = String(hhmm || '').trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return '';
  const h = Number(m[1]);
  const min = m[2];
  const isPm = h >= 12;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${isPm ? '오후' : '오전'} ${String(h12).padStart(2, '0')}:${min}`;
}

export function formatShortMdRange(startYmd: string, endYmd: string): string {
  if (!startYmd || !endYmd || endYmd <= startYmd) return '';
  const [, sm, sd] = startYmd.split('-').map(Number);
  const [, em, ed] = endYmd.split('-').map(Number);
  return `${sm}/${sd} ~ ${em}/${ed}`;
}

export function isEventOnDate(ev: FarmJournalUnifiedEvent, ymd: string): boolean {
  if (!ev.startDate) return false;
  const end = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
  return ymd >= ev.startDate && ymd <= end;
}

export interface CalendarCellDay {
  ymd: string;
  dayNum: number;
  inCurrentMonth: boolean;
  dayOfWeek: number; // 0(일) ~ 6(토)
}

export function buildMonthCalendarGrid(year: number, month1Based: number): CalendarCellDay[] {
  const firstDayOfMonth = new Date(Date.UTC(year, month1Based - 1, 1));
  const startDow = firstDayOfMonth.getUTCDay(); // 0=일
  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;
  const cells: CalendarCellDay[] = [];

  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(Date.UTC(year, month1Based - 1, 1 - startDow + i));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      ymd,
      dayNum: d,
      inCurrentMonth: y === year && m === month1Based,
      dayOfWeek: dt.getUTCDay(),
    });
  }
  return cells;
}

export function buildWeekCalendarGrid(anchorYmd: string): CalendarCellDay[] {
  const safeYmd = /^\d{4}-\d{2}-\d{2}$/.test(anchorYmd) ? anchorYmd : getKstTodayYmd();
  const [y, m, d] = safeYmd.split('-').map(Number);
  const anchorDt = new Date(Date.UTC(y, m - 1, d));
  const dow = anchorDt.getUTCDay();
  const cells: CalendarCellDay[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - dow + i));
    const cy = dt.getUTCFullYear();
    const cm = dt.getUTCMonth() + 1;
    const cd = dt.getUTCDate();
    cells.push({
      ymd: `${cy}-${String(cm).padStart(2, '0')}-${String(cd).padStart(2, '0')}`,
      dayNum: cd,
      inCurrentMonth: cy === y && cm === m,
      dayOfWeek: i,
    });
  }
  return cells;
}

export const GENERAL_QUICK_TAGS: string[] = [
  '농자재 구입',
  '농기계 수리',
  '출하·납품',
  '영농 교육',
  '인력·품앗이',
  '시설 점검',
];

export const CROP_WORK_QUICK_TAGS: string[] = [
  '배수로 정비',
  '보식·솎기',
  '지주·끈 보강',
  '환기·차광 관리',
  '병해충 예찰',
  '관수·물주기',
];

export const ALARM_OPTION_LABELS: Record<string, string> = {
  NONE: '알림 없음',
  SAME_DAY_08: '당일 오전 8시 (앱 내 브리핑)',
  BEFORE_1D: '1일 전 (앱 내 브리핑)',
  BEFORE_3D: '3일 전 (앱 내 브리핑)',
};
