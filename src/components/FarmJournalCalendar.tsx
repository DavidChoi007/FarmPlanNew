import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  HelpCircle,
  CloudSun,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Sprout,
  ArrowUpRight,
  X,
} from 'lucide-react';
import {
  CustomFarmJournalEventRecord,
  FarmJournalCropOption,
  FarmJournalDayWeather,
  FarmJournalUnifiedEvent,
  buildMonthCalendarGrid,
  formatKoreanAmPmTime,
  formatKoreanMonthDay,
  formatShortMdRange,
  getKstTodayYmd,
  isEventOnDate,
  resolveCropColorTheme,
} from '../types/farmJournal';
import { FarmJournalEventModal } from './FarmJournalEventModal';

interface FarmJournalCalendarProps {
  isLoggedIn: boolean;
  email: string;
  isLoadingEvents: boolean;
  unifiedEvents: FarmJournalUnifiedEvent[];
  cropOptions: FarmJournalCropOption[];
  selectedDate: string;
  onSelectDate: (ymd: string) => void;
  activeFilterKey: string;
  onChangeFilterKey: (key: string) => void;
  initialSubView?: 'month' | 'day_list';
  onChangeSubView?: (nextView: 'month' | 'day_list') => void;
  weatherByDate?: Record<string, FarmJournalDayWeather>;
  onOpenCropScheduleTask: (
    ev: FarmJournalUnifiedEvent,
    fromSubView: 'month' | 'day_list'
  ) => void;
  onOpenRelatedCrop?: (requestNo: string) => void;
  onNavigateAddCrop: () => void;
  onRequestLogin: () => void;
  onCustomEventSaved: (saved: CustomFarmJournalEventRecord, isEdit: boolean) => void;
  onCustomEventDeleted: (eventId: string) => void;
  onGoHome?: () => void;
}

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

// 작물/기타 썸네일 아이콘 렌더러 (첨부 시안 1 좌측 아이콘 박스 1:1 구현)
const EventThumbnailBadge: React.FC<{ ev: FarmJournalUnifiedEvent }> = ({ ev }) => {
  const key = ev.cropFilterKey;

  if (ev.source === 'CUSTOM_JOURNAL' && key === '기타') {
    return (
      <div
        className="w-[46px] h-[46px] rounded-[13px] flex items-center justify-center shrink-0"
        style={{ backgroundColor: ev.softBgHex || '#FFF8EB' }}
      >
        <svg viewBox="0 0 32 32" className="w-[26px] h-[26px]" fill="none">
          <rect
            x="5.5"
            y="7.5"
            width="21"
            height="19"
            rx="3.5"
            stroke={ev.colorHex || '#F59E0B'}
            strokeWidth="2.3"
          />
          <path
            d="M11 4.5V9M21 4.5V9M5.5 13.5H26.5"
            stroke={ev.colorHex || '#F59E0B'}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (key === '배추') {
    return (
      <div className="w-[46px] h-[46px] rounded-[13px] bg-[#EEF7F0] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 40 40" className="w-[30px] h-[30px]" fill="none">
          <circle cx="20" cy="21" r="13" fill="#4ADE80" />
          <path
            d="M12 18C12 12.5 16 9 20 9C24 9 28 12.5 28 18C28 24.5 24.5 31 20 31C15.5 31 12 24.5 12 18Z"
            fill="#86EFAC"
          />
          <path
            d="M9.5 19.5C9.5 14 13.5 11.5 16.5 14.5C18.5 16.5 18 23.5 14 27.5C11 26.5 9.5 23 9.5 19.5Z"
            fill="#22C55E"
          />
          <path
            d="M30.5 19.5C30.5 14 26.5 11.5 23.5 14.5C21.5 16.5 22 23.5 26 27.5C29 26.5 30.5 23 30.5 19.5Z"
            fill="#16A34A"
          />
          <path
            d="M20 13V28M16 17.5C17.5 18.8 18.8 20.5 20 22.5M24 17.5C22.5 18.8 21.2 20.5 20 22.5"
            stroke="#ECFDF5"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (key === '마늘') {
    return (
      <div className="w-[46px] h-[46px] rounded-[13px] bg-[#F4EFFB] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 40 40" className="w-[30px] h-[30px]" fill="none">
          <path
            d="M20 7C21.2 10.5 22.5 13 25.5 15.5C28.8 18.2 30.5 21.3 30.5 24.5C30.5 29.2 26 32.5 20 32.5C14 32.5 9.5 29.2 9.5 24.5C9.5 21.3 11.2 18.2 14.5 15.5C17.5 13 18.8 10.5 20 7Z"
            fill="#EAD9E8"
            stroke="#C4A5C8"
            strokeWidth="1.4"
          />
          <path
            d="M20 10C17.5 15.5 16 20.5 16.5 31.8M20 10C22.5 15.5 24 20.5 23.5 31.8"
            stroke="#D1B3D4"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (key === '오이') {
    return (
      <div className="w-[46px] h-[46px] rounded-[13px] bg-[#EEF5FF] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 40 40" className="w-[30px] h-[30px]" fill="none">
          <rect
            x="16"
            y="7"
            width="9"
            height="26"
            rx="4.5"
            transform="rotate(28 20 20)"
            fill="#22C55E"
            stroke="#15803D"
            strokeWidth="1.5"
          />
          <circle cx="19" cy="17" r="1.2" fill="#BBF7D0" />
          <circle cx="22" cy="22" r="1.2" fill="#BBF7D0" />
          <circle cx="17" cy="24" r="1.2" fill="#BBF7D0" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="w-[46px] h-[46px] rounded-[13px] flex items-center justify-center shrink-0"
      style={{ backgroundColor: ev.softBgHex || '#EDF7F0' }}
    >
      <Sprout className="w-6 h-6" style={{ color: ev.colorHex || '#0E712F' }} />
    </div>
  );
};

export const FarmJournalCalendar: React.FC<FarmJournalCalendarProps> = ({
  isLoggedIn,
  email,
  isLoadingEvents,
  unifiedEvents,
  cropOptions,
  selectedDate,
  onSelectDate,
  activeFilterKey,
  onChangeFilterKey,
  initialSubView = 'month',
  onChangeSubView,
  weatherByDate,
  onOpenCropScheduleTask,
  onOpenRelatedCrop,
  onNavigateAddCrop,
  onRequestLogin,
  onCustomEventSaved,
  onCustomEventDeleted,
  onGoHome,
}) => {
  const todayKst = useMemo(() => getKstTodayYmd(), []);

  const [viewYear, setViewYear] = useState<number>(() => {
    const m = /^(\d{4})-(\d{2})/.exec(selectedDate);
    return m ? Number(m[1]) : Number(todayKst.slice(0, 4));
  });
  const [viewMonth, setViewMonth] = useState<number>(() => {
    const m = /^(\d{4})-(\d{2})/.exec(selectedDate);
    return m ? Number(m[2]) : Number(todayKst.slice(5, 7));
  });

  // 모바일 서브 뷰: 'month' (월간 캘린더 메인) | 'day_list' (특정 날짜 전체 일정 리스트 전용 페이지)
  const [calendarSubView, setCalendarSubViewState] = useState<'month' | 'day_list'>(initialSubView);
  const setCalendarSubView = (nextView: 'month' | 'day_list') => {
    setCalendarSubViewState(nextView);
    if (onChangeSubView) onChangeSubView(nextView);
  };
  const [pcPreviewEvent, setPcPreviewEvent] = useState<FarmJournalUnifiedEvent | null>(null);

  // 모달리스 안내창: 일정 없는 날짜 터치 시 "저장된 일정이 없습니다."
  const [emptyDateAlertYmd, setEmptyDateAlertYmd] = useState<string | null>(null);
  // 상단 ? 도움말 모달리스 팝업
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // 일정 추가/수정/상세 페이지 모달
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail'>('create');
  const [modalEvent, setModalEvent] = useState<FarmJournalUnifiedEvent | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    setCalendarSubViewState(initialSubView);
  }, [initialSubView]);

  useEffect(() => {
    const m = /^(\d{4})-(\d{2})/.exec(selectedDate);
    if (m) {
      setViewYear(Number(m[1]));
      setViewMonth(Number(m[2]));
    }
  }, [selectedDate]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  // 범례 및 필터 항목 구성 (배추 · 오이 · 마늘 · 기타 기본 + 사용자 등록 작물)
  const legendItems = useMemo(() => {
    const map = new Map<string, { key: string; hex: string; softBg: string }>();
    cropOptions.forEach((cp) => {
      const theme = resolveCropColorTheme(cp.cropName);
      if (theme.key !== '기타' && !map.has(theme.key)) {
        map.set(theme.key, theme);
      }
    });
    unifiedEvents.forEach((ev) => {
      if (ev.cropFilterKey !== '기타' && !map.has(ev.cropFilterKey)) {
        map.set(ev.cropFilterKey, {
          key: ev.cropFilterKey,
          hex: ev.colorHex,
          softBg: ev.softBgHex,
        });
      }
    });
    const list = Array.from(map.values());
    list.push(resolveCropColorTheme('기타'));
    return list;
  }, [cropOptions, unifiedEvents]);

  // 작물 필터 적용된 이벤트
  const filteredEvents = useMemo(() => {
    return unifiedEvents.filter((ev) => {
      if (activeFilterKey !== '전체' && ev.cropFilterKey !== activeFilterKey) {
        return false;
      }
      return true;
    });
  }, [unifiedEvents, activeFilterKey]);

  const monthCells = useMemo(() => buildMonthCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  // 날짜별 이벤트 맵
  const eventsByDateMap = useMemo(() => {
    const map = new Map<string, FarmJournalUnifiedEvent[]>();
    const allGridDays = new Set<string>();
    monthCells.forEach((c) => allGridDays.add(c.ymd));
    allGridDays.add(selectedDate);

    allGridDays.forEach((ymd) => {
      const matched = filteredEvents.filter((ev) => isEventOnDate(ev, ymd));
      if (matched.length > 0) {
        map.set(ymd, matched);
      }
    });
    return map;
  }, [filteredEvents, monthCells, selectedDate]);

  // 선택된 날짜의 일정 목록
  const selectedDateEvents = useMemo(() => {
    const list = eventsByDateMap.get(selectedDate) || [];
    return [...list].sort((a, b) => {
      const aTime = a.isAllDay ? '00:00' : a.eventTime || '09:00';
      const bTime = b.isAllDay ? '00:00' : b.eventTime || '09:00';
      return aTime.localeCompare(bTime);
    });
  }, [eventsByDateMap, selectedDate]);

  const moveMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    const ny = dt.getUTCFullYear();
    const nm = dt.getUTCMonth() + 1;
    setViewYear(ny);
    setViewMonth(nm);
  };

  const handleGoToday = () => {
    const ty = Number(todayKst.slice(0, 4));
    const tm = Number(todayKst.slice(5, 7));
    setViewYear(ty);
    setViewMonth(tm);
    onSelectDate(todayKst);
    setEmptyDateAlertYmd(null);
  };

  // [방안 A + 규칙 4] 날짜 터치 핸들러
  // - 일정이 1건 이상 있으면 해당 날짜 전체 리스트 페이지(day_list)로 즉시 이동 (모바일)
  // - 일정이 0건이면 리스트 페이지로 이동하지 않고 "저장된 일정이 없습니다." 모달리스 창 출력
  const handleDateCellClick = (ymd: string, isPcDesktop = false) => {
    const cy = Number(ymd.slice(0, 4));
    const cm = Number(ymd.slice(5, 7));
    if (cy !== viewYear || cm !== viewMonth) {
      setViewYear(cy);
      setViewMonth(cm);
    }
    onSelectDate(ymd);
    setPcPreviewEvent(null);

    const dayList = filteredEvents.filter((ev) => isEventOnDate(ev, ymd));
    if (dayList.length === 0) {
      setEmptyDateAlertYmd(ymd);
      return;
    }

    setEmptyDateAlertYmd(null);
    if (!isPcDesktop) {
      setCalendarSubView('day_list');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleOpenCreateModal = (targetYmd?: string) => {
    setEmptyDateAlertYmd(null);
    if (!isLoggedIn) {
      onRequestLogin();
      return;
    }
    if (targetYmd && targetYmd !== selectedDate) {
      onSelectDate(targetYmd);
    }
    setModalEvent(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const handleEventItemClick = (
    ev: FarmJournalUnifiedEvent,
    fromSubView: 'month' | 'day_list',
    isPcDesktop = false
  ) => {
    if (ev.source === 'CROP_SCHEDULE') {
      if (isPcDesktop) {
        setPcPreviewEvent(ev);
      } else {
        onOpenCropScheduleTask(ev, fromSubView);
      }
      return;
    }
    setModalEvent(ev);
    setModalMode('detail');
    setModalOpen(true);
  };

  const formatEventTimeSubline = (ev: FarmJournalUnifiedEvent): string => {
    if (ev.isAllDay) return '하루 종일';
    if (ev.eventTime) {
      const startStr = formatKoreanAmPmTime(ev.eventTime);
      const endStr = ev.endTime ? formatKoreanAmPmTime(ev.endTime) : '';
      return endStr && endStr !== startStr ? `${startStr} ~ ${endStr}` : startStr;
    }
    if (ev.source === 'CROP_SCHEDULE') {
      return ev.stageGroupName ? `${ev.stageGroupName} · 재배일정` : '오전 09:00';
    }
    return '하루 종일';
  };

  const selectedDayWeather = weatherByDate?.[selectedDate];

  // 시안 1 스타일 일정 행 렌더러 (작물 아이콘 + 컬러 캡슐 배지 + 일정명 + 시계 시간 + >)
  const renderScheduleRow = (
    ev: FarmJournalUnifiedEvent,
    fromSubView: 'month' | 'day_list',
    isPcDesktop = false,
    showFullMeta = false
  ) => {
    const isSelectedPreview = isPcDesktop && pcPreviewEvent?.id === ev.id;
    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => handleEventItemClick(ev, fromSubView, isPcDesktop)}
        className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition cursor-pointer active:bg-slate-50 ${
          isSelectedPreview ? 'bg-[#EEF8F1]' : 'hover:bg-[#FAFDFB]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <EventThumbnailBadge ev={ev} />
          <div className="min-w-0 flex-1">
            {/* 1줄: 컬러 캡슐 배지 + 굵은 일정명 */}
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="px-2.5 py-[2px] rounded-full text-[12px] font-extrabold text-white shrink-0 leading-snug"
                style={{ backgroundColor: ev.colorHex }}
              >
                {ev.cropLabel}
              </span>
              <span className="text-[16px] font-extrabold text-[#111827] tracking-[-0.02em] truncate">
                {ev.title}
              </span>
            </div>

            {/* 2줄: 시계 + 시간 (및 상세 페이지일 때 장소·기간·상태 표시) */}
            <div className="mt-1 flex items-center gap-2 text-[13.5px] font-medium text-[#6B7280] flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                <span>{formatEventTimeSubline(ev)}</span>
              </span>
              {ev.isMultiDay && (
                <span className="text-[12px] font-semibold text-slate-500">
                  ({formatShortMdRange(ev.startDate, ev.endDate)})
                </span>
              )}
              {showFullMeta && ev.location && (
                <span className="inline-flex items-center gap-0.5 text-[12.5px] text-slate-600 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{ev.location}</span>
                </span>
              )}
              {showFullMeta && ev.status === 'DONE' && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11.5px] font-extrabold">
                  <CheckCircle2 className="w-3 h-3" />
                  완료
                </span>
              )}
              {showFullMeta && ev.status === 'OVERDUE' && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11.5px] font-extrabold">
                  <AlertTriangle className="w-3 h-3" />
                  지연
                </span>
              )}
            </div>

            {showFullMeta && ev.memo && (
              <div className="mt-1 text-[12.5px] font-medium text-slate-500 line-clamp-1">
                {ev.memo}
              </div>
            )}
          </div>
        </div>

        <ChevronRight className="w-5 h-5 text-[#6B7280] shrink-0" />
      </button>
    );
  };

  return (
    <div className="w-full">
      {/* 저장/삭제 토스트 */}
      {toastMsg && (
        <div className="fixed bottom-28 lg:bottom-8 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[13.5px] font-bold shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* ==================== [모바일 전용: 1) 월간 캘린더 메인(시안 1:1) ↔ 2) 일자별 전체 리스트 전용 페이지] ==================== */}
      <div className="lg:hidden min-h-[100dvh] bg-white pb-[120px]">
        {calendarSubView === 'day_list' ? (
          /* -------------------- 모바일 서브뷰 2: 선택한 날짜 전체 일정 리스트 페이지 -------------------- */
          <div className="min-h-[100dvh] bg-[#F7F9F8] flex flex-col">
            {/* 상단 진한 그린 바 */}
            <div
              className="sticky top-0 z-30 bg-[#0E712F] text-white px-4 h-[58px] flex items-center justify-between gap-2 shadow-xs"
              style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setCalendarSubView('month')}
                  aria-label="캘린더로 돌아가기"
                  className="w-9 h-9 -ml-1 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer transition shrink-0"
                >
                  <ArrowLeft className="w-6 h-6 stroke-[2.3]" />
                </button>
                <div className="min-w-0">
                  <div className="text-[19px] font-extrabold tracking-[-0.02em] truncate">
                    {formatKoreanMonthDay(selectedDate)}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/20 text-white text-[13px] font-extrabold shrink-0">
                총 {selectedDateEvents.length}건
              </span>
            </div>

            <div className="px-4 pt-4 space-y-3.5 flex-1">
              {selectedDayWeather && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[12.5px] font-bold">
                  <CloudSun className="w-4 h-4" />
                  <span>예상 날씨: {selectedDayWeather.summary}</span>
                </div>
              )}

              {selectedDateEvents.length === 0 ? (
                <div className="rounded-[20px] bg-white border border-slate-200 p-8 text-center space-y-3">
                  <div className="text-[16px] font-extrabold text-slate-800">
                    저장된 일정이 없습니다.
                  </div>
                  <p className="text-[13px] font-medium text-slate-500">
                    아래 버튼을 눌러 이 날짜에 새 일정을 등록해 보세요.
                  </p>
                </div>
              ) : (
                <div className="rounded-[20px] bg-white border border-slate-200/90 overflow-hidden divide-y divide-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                  {selectedDateEvents.map((ev) =>
                    renderScheduleRow(ev, 'day_list', false, true)
                  )}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreateModal(selectedDate)}
                  className="w-full h-[52px] rounded-full bg-[#0E712F] hover:bg-[#0B5D26] active:scale-[0.99] text-white font-extrabold text-[17px] inline-flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(14,113,47,0.25)] cursor-pointer transition"
                >
                  <Plus className="w-5 h-5 stroke-[2.6]" />
                  <span>일정 추가</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* -------------------- 모바일 서브뷰 1: 월간 캘린더 메인 (첨부 이미지 1 1:1) -------------------- */
          <div className="bg-white">
            {/* 1) 상단 진한 그린 헤더 (← 캘린더 ? ) */}
            <div
              className="sticky top-0 z-30 bg-[#0E712F] text-white px-4 h-[58px] flex items-center justify-between gap-2 shadow-xs"
              style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
            >
              <div className="flex items-center gap-2.5">
                {onGoHome && (
                  <button
                    type="button"
                    onClick={onGoHome}
                    aria-label="뒤로가기"
                    className="w-9 h-9 -ml-1 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer transition"
                  >
                    <ArrowLeft className="w-6 h-6 stroke-[2.3]" />
                  </button>
                )}
                <CalendarIcon className="w-6 h-6 stroke-[2.1]" />
                <h1 className="text-[21px] font-extrabold tracking-[-0.02em]">캘린더</h1>
              </div>

              <button
                type="button"
                onClick={() => setIsHelpOpen(true)}
                aria-label="캘린더 도움말"
                className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer transition"
              >
                <HelpCircle className="w-6 h-6 stroke-[2]" />
              </button>
            </div>

            <div className="px-4 pt-4 space-y-4">
              {/* 비로그인 안내 배너 */}
              {!isLoggedIn && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="text-[13px] font-bold text-emerald-950 leading-snug">
                    로그인하시면 재배일정이 자동 연동되고 개인 일정도 저장할 수 있습니다.
                  </div>
                  <button
                    type="button"
                    onClick={onRequestLogin}
                    className="px-3.5 py-1.5 rounded-full bg-[#0E712F] text-white text-[12.5px] font-extrabold shrink-0 cursor-pointer"
                  >
                    로그인
                  </button>
                </div>
              )}

              {/* 2) 월 네비게이션 (< 2026년 12월 > 오늘) */}
              <div className="relative flex items-center justify-center pt-0.5">
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => moveMonth(-1)}
                    aria-label="이전 달"
                    className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#111827] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
                  </button>
                  <span className="text-[20px] font-black text-[#111827] tracking-[-0.03em] min-w-[116px] text-center">
                    {viewYear}년 {viewMonth}월
                  </span>
                  <button
                    type="button"
                    onClick={() => moveMonth(1)}
                    aria-label="다음 달"
                    className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#111827] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 stroke-[2.4]" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleGoToday}
                  className="absolute right-0 px-3.5 py-1.5 rounded-full bg-[#F2F4F3] hover:bg-[#E5EAE7] text-[#374151] text-[13px] font-bold cursor-pointer transition"
                >
                  오늘
                </button>
              </div>

              {/* 3) 요일 헤더 + 월간 캘린더 그리드 */}
              <div>
                <div className="grid grid-cols-7 text-center pb-2.5">
                  {WEEKDAY_LABELS.map((w, idx) => (
                    <div
                      key={w}
                      className={`text-[14px] font-extrabold ${
                        idx === 0
                          ? 'text-[#DC2626]'
                          : idx === 6
                            ? 'text-[#1D4ED8]'
                            : 'text-[#111827]'
                      }`}
                    >
                      {w}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1.5">
                  {monthCells.map((cell) => {
                    if (!cell.inCurrentMonth) {
                      return <div key={cell.ymd} className="h-[48px]" />;
                    }

                    const dayEvents = eventsByDateMap.get(cell.ymd) || [];
                    const isSelected = cell.ymd === selectedDate;
                    const isToday = cell.ymd === todayKst;

                    // 해당 날짜의 컬러 도트 최대 3개 (중복 색상 정리)
                    const dotColors: string[] = [];
                    for (const ev of dayEvents) {
                      if (!dotColors.includes(ev.colorHex)) {
                        dotColors.push(ev.colorHex);
                      }
                      if (dotColors.length >= 3) break;
                    }

                    return (
                      <button
                        key={cell.ymd}
                        type="button"
                        onClick={() => handleDateCellClick(cell.ymd, false)}
                        className={`h-[48px] mx-auto w-[46px] rounded-[12px] flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#0E712F] text-white shadow-[0_3px_10px_rgba(14,113,47,0.28)]'
                            : isToday
                              ? 'bg-[#EDF7F0] ring-1 ring-[#0E712F] text-[#0E712F]'
                              : 'hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`text-[17px] leading-none ${
                            isSelected || isToday ? 'font-black' : 'font-bold'
                          } ${
                            !isSelected && !isToday
                              ? cell.dayOfWeek === 0
                                ? 'text-[#DC2626]'
                                : cell.dayOfWeek === 6
                                  ? 'text-[#1D4ED8]'
                                  : 'text-[#111827]'
                              : ''
                          }`}
                        >
                          {cell.dayNum}
                        </span>

                        <div className="h-[7px] flex items-center justify-center gap-[3px]">
                          {dotColors.map((color, idx) => (
                            <span
                              key={idx}
                              className="w-[6px] h-[6px] rounded-full"
                              style={{
                                backgroundColor: isSelected ? '#FFFFFF' : color,
                              }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4) 작물별 컬러 범례 (클릭 시 필터 토글 가능) */}
              <div className="flex items-center justify-center gap-4 flex-wrap py-1 border-b border-slate-100 pb-3">
                {legendItems.map((item) => {
                  const isActiveFilter = activeFilterKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        onChangeFilterKey(isActiveFilter ? '전체' : item.key)
                      }
                      className={`inline-flex items-center gap-1.5 text-[13.5px] cursor-pointer px-2 py-0.5 rounded-full transition ${
                        isActiveFilter
                          ? 'bg-slate-100 font-black text-[#111827] ring-1 ring-slate-300'
                          : activeFilterKey === '전체'
                            ? 'font-bold text-[#1F2937]'
                            : 'font-medium text-slate-400'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.hex }}
                      />
                      <span>{item.key}</span>
                    </button>
                  );
                })}
              </div>

              {/* 5) 선택 날짜 요약 일정 카드 박스 (첨부 이미지 1 하단 카드 1:1) */}
              <div className="rounded-[18px] border border-slate-200/90 bg-white overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedDateEvents.length > 0) {
                      setCalendarSubView('day_list');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      setEmptyDateAlertYmd(selectedDate);
                    }
                  }}
                  className="w-full px-4 py-3 bg-[#F6F8F7] border-b border-slate-100 flex items-center justify-between cursor-pointer hover:bg-[#EEF3F0] transition"
                >
                  <span className="text-[16px] font-black text-[#111827] tracking-[-0.02em]">
                    {formatKoreanMonthDay(selectedDate)}
                  </span>
                  <span className="text-[15px] font-extrabold text-[#111827]">
                    {selectedDateEvents.length}건
                  </span>
                </button>

                {isLoadingEvents ? (
                  <div className="p-6 text-center text-[13.5px] font-semibold text-slate-500">
                    일정을 불러오는 중입니다...
                  </div>
                ) : selectedDateEvents.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <div className="text-[14.5px] font-bold text-slate-600">
                      저장된 일정이 없습니다.
                    </div>
                    {isLoggedIn && cropOptions.length === 0 && (
                      <button
                        type="button"
                        onClick={onNavigateAddCrop}
                        className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0E712F] text-[12.5px] font-extrabold cursor-pointer"
                      >
                        + 재배작물 추가하기
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedDateEvents.map((ev) =>
                      renderScheduleRow(ev, 'month', false, false)
                    )}
                  </div>
                )}
              </div>

              {/* 6) 하단 풀와이드 '+ 일정 추가' 짙은 그린 캡슐 버튼 (첨부 이미지 1 1:1) */}
              <div className="pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreateModal(selectedDate)}
                  className="w-full h-[54px] rounded-full bg-[#0E712F] hover:bg-[#0B5D26] active:scale-[0.99] text-white font-extrabold text-[18px] tracking-[-0.02em] inline-flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(14,113,47,0.28)] cursor-pointer transition"
                >
                  <Plus className="w-5 h-5 stroke-[2.8]" />
                  <span>일정 추가</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== [PC / 태블릿 전용 좌·우 2단 캘린더] ==================== */}
      <div className="hidden lg:block space-y-5">
        {/* 상단 헤더 */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0E712F] text-white flex items-center justify-center shadow-xs">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-[22px] font-black text-[#111827] tracking-[-0.03em]">
                캘린더
              </h1>
              <p className="text-[13px] font-semibold text-slate-500">
                내 모든 재배작물의 생육단계 일정 자동 연동 및 개인 영농 일정을 한눈에 관리합니다.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* 작물 범례 겸 필터 */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeFilterKey('전체')}
                className={`px-3 py-1.5 rounded-full text-[13px] font-extrabold border cursor-pointer transition ${
                  activeFilterKey === '전체'
                    ? 'bg-[#0E712F] text-white border-[#0E712F]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                전체
              </button>
              {legendItems.map((item) => {
                const isSelected = activeFilterKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onChangeFilterKey(isSelected ? '전체' : item.key)}
                    className={`px-3 py-1.5 rounded-full text-[13px] font-extrabold border inline-flex items-center gap-1.5 cursor-pointer transition ${
                      isSelected
                        ? 'text-white'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: item.hex, borderColor: item.hex }
                        : undefined
                    }
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: isSelected ? '#FFFFFF' : item.hex }}
                    />
                    <span>{item.key}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleOpenCreateModal(selectedDate)}
              className="h-10 px-5 rounded-full bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
              <span>일정 추가</span>
            </button>
          </div>
        </div>

        {/* 비로그인 안내 */}
        {!isLoggedIn && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex items-center justify-between gap-4">
            <div className="text-[14.5px] font-bold text-emerald-950">
              로그인하시면 등록된 모든 재배작물의 생육일정이 캘린더에 자동 연동되며 개인 일정도 저장할 수 있습니다.
            </div>
            <button
              type="button"
              onClick={onRequestLogin}
              className="px-5 py-2.5 rounded-full bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14px] font-extrabold cursor-pointer shrink-0"
            >
              로그인하기
            </button>
          </div>
        )}

        {/* 좌(캘린더) · 우(선택 날짜 일정 리스트) 2단 분할 */}
        <div className="grid grid-cols-12 gap-5 items-start">
          <div className="col-span-7 xl:col-span-8 rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5">
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveMonth(-1)}
                  className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="text-[21px] font-black text-[#111827] tracking-[-0.03em] px-2">
                  {viewYear}년 {viewMonth}월
                </h2>
                <button
                  type="button"
                  onClick={() => moveMonth(1)}
                  className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleGoToday}
                className="px-4 py-1.5 rounded-full bg-[#F2F4F3] hover:bg-[#E5EAE7] text-[#374151] text-[13px] font-extrabold cursor-pointer"
              >
                오늘
              </button>
            </div>

            <div className="grid grid-cols-7 border-y border-slate-200 bg-slate-50/80">
              {WEEKDAY_LABELS.map((w, idx) => (
                <div
                  key={w}
                  className={`py-2.5 text-center text-[13px] font-extrabold ${
                    idx === 0
                      ? 'text-[#DC2626]'
                      : idx === 6
                        ? 'text-[#1D4ED8]'
                        : 'text-slate-600'
                  }`}
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 border-l border-slate-200">
              {monthCells.map((cell) => {
                const dayEvents = eventsByDateMap.get(cell.ymd) || [];
                const isSelected = cell.ymd === selectedDate;
                const isToday = cell.ymd === todayKst;
                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() => handleDateCellClick(cell.ymd, true)}
                    className={`min-h-[104px] p-1.5 border-r border-b border-slate-200 text-left flex flex-col justify-start transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#EEF8F1] ring-2 ring-inset ring-[#0E712F]'
                        : cell.inCurrentMonth
                          ? 'bg-white hover:bg-slate-50/90'
                          : 'bg-slate-50/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span
                        className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-[13px] ${
                          isSelected
                            ? 'bg-[#0E712F] text-white font-black'
                            : isToday
                              ? 'bg-[#DFF2E5] text-[#0E712F] font-black ring-1 ring-[#0E712F]'
                              : cell.inCurrentMonth
                                ? cell.dayOfWeek === 0
                                  ? 'text-[#DC2626] font-bold'
                                  : cell.dayOfWeek === 6
                                    ? 'text-[#1D4ED8] font-bold'
                                    : 'text-slate-800 font-bold'
                                : 'text-slate-400 font-medium'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[11px] font-extrabold text-slate-400 pr-1">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="w-full space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          className="px-1.5 py-0.5 rounded-md text-[11px] font-bold truncate flex items-center gap-1"
                          style={{
                            backgroundColor: ev.softBgHex,
                            color: ev.colorHex,
                            borderLeft: `3px solid ${ev.colorHex}`,
                          }}
                        >
                          <span className="truncate">{ev.title}</span>
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-[10.5px] font-extrabold text-slate-500 pl-1">
                          +{dayEvents.length - 3}건 더보기
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-5 xl:col-span-4 space-y-4 sticky top-20">
            <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-4 bg-[#F6F8F7] border-b border-slate-200/80 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[18px] font-black text-[#111827] tracking-[-0.02em]">
                    {formatKoreanMonthDay(selectedDate)}
                  </div>
                  {selectedDayWeather && (
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-bold text-sky-700">
                      <CloudSun className="w-3.5 h-3.5" />
                      <span>{selectedDayWeather.summary}</span>
                    </div>
                  )}
                </div>
                <span className="text-[15px] font-extrabold text-[#111827]">
                  {selectedDateEvents.length}건
                </span>
              </div>

              {isLoadingEvents ? (
                <div className="py-10 text-center text-[13.5px] font-semibold text-slate-500">
                  일정을 불러오는 중입니다...
                </div>
              ) : selectedDateEvents.length === 0 ? (
                <div className="p-7 text-center space-y-3">
                  <div className="text-[15px] font-bold text-slate-600">
                    저장된 일정이 없습니다.
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenCreateModal(selectedDate)}
                    className="px-4 py-2 rounded-full bg-[#EDF7F0] hover:bg-[#DFF1E5] text-[#0E712F] text-[13.5px] font-extrabold cursor-pointer"
                  >
                    + 이 날짜에 일정 추가
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                  {selectedDateEvents.map((ev) =>
                    renderScheduleRow(ev, 'month', true, true)
                  )}
                </div>
              )}

              <div className="p-4 border-t border-slate-100 bg-white">
                <button
                  type="button"
                  onClick={() => handleOpenCreateModal(selectedDate)}
                  className="w-full h-11 rounded-full bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[15px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition"
                >
                  <Plus className="w-4 h-4 stroke-[2.6]" />
                  <span>일정 추가</span>
                </button>
              </div>
            </div>

            {/* PC 전용: 생육단계 재배일정 요약 프리뷰 -> 세부보기 이동 */}
            {pcPreviewEvent && pcPreviewEvent.source === 'CROP_SCHEDULE' && (
              <div className="rounded-3xl bg-[#F4FAF6] border border-emerald-200 shadow-xs p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-[#0E712F]">
                    <Sprout className="w-4 h-4" />
                    <span>생육단계 재배일정</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPcPreviewEvent(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <div className="text-[13px] font-bold text-slate-600">
                    {pcPreviewEvent.cropLabel}
                    {pcPreviewEvent.subLocationLabel ? ` · ${pcPreviewEvent.subLocationLabel}` : ''}
                    {pcPreviewEvent.stageGroupName ? ` (${pcPreviewEvent.stageGroupName})` : ''}
                  </div>
                  <div className="mt-0.5 text-[17px] font-black text-[#111827]">
                    {pcPreviewEvent.title}
                  </div>
                </div>
                {pcPreviewEvent.memo && (
                  <p className="text-[13px] font-medium text-slate-700 bg-white rounded-xl p-3 border border-emerald-100 leading-relaxed">
                    {pcPreviewEvent.memo}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onOpenCropScheduleTask(pcPreviewEvent, 'month')}
                  className="w-full h-11 rounded-full bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <span>생육단계 세부보기로 이동</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== [모달리스 안내창: 일정 없는 날짜 터치 시 "저장된 일정이 없습니다."] ==================== */}
      {emptyDateAlertYmd && (
        <div className="fixed inset-0 z-[75] pointer-events-none flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto w-full max-w-[320px] rounded-[26px] bg-white border-2 border-[#BFD2C7] shadow-[0_24px_60px_rgba(15,23,42,0.24)] p-6 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#EFF8F1] border border-[#CBEAD3] text-[#0E712F] flex items-center justify-center mx-auto">
              <CalendarIcon className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <div className="text-[13px] font-bold text-[#0E712F]">
                {formatKoreanMonthDay(emptyDateAlertYmd)}
              </div>
              <div className="text-[17px] font-black text-[#111827] tracking-[-0.02em]">
                저장된 일정이 없습니다.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEmptyDateAlertYmd(null)}
                className="py-2.5 px-3 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-[14px] cursor-pointer transition"
              >
                확인
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreateModal(emptyDateAlertYmd)}
                className="py-2.5 px-3 rounded-full bg-[#0E712F] hover:bg-[#0B5D26] text-white font-extrabold text-[14px] cursor-pointer transition"
              >
                + 일정 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== [도움말 모달리스 창 (? 버튼 클릭 시)] ==================== */}
      {isHelpOpen && (
        <div className="fixed inset-0 z-[75] pointer-events-none flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto w-full max-w-[340px] rounded-[26px] bg-white border-2 border-[#BFD2C7] shadow-[0_24px_60px_rgba(15,23,42,0.24)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-[17px] font-black text-[#111827]">캘린더 이용 안내</div>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-[13.5px] font-medium text-slate-700 leading-relaxed list-disc pl-4">
              <li>등록된 모든 작물의 생육단계 재배일정이 캘린더에 자동 표시됩니다.</li>
              <li>
                <b>+ 일정 추가</b>로 농자재 구입·농기계 수리·개인 일정 등을 자유롭게 등록할 수 있습니다.
              </li>
              <li>일정이 있는 날짜를 누르면 해당 날짜 전체 목록이 열리고, 각 항목을 눌러 세부 내용을 확인할 수 있습니다.</li>
            </ul>
            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              className="w-full py-2.5 rounded-full bg-[#0E712F] text-white font-extrabold text-[14.5px] cursor-pointer"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {/* ==================== [일정 추가 / 수정 / 세부보기 페이지 모달] ==================== */}
      <FarmJournalEventModal
        isOpen={modalOpen}
        mode={modalMode}
        defaultDateYmd={selectedDate}
        initialEvent={modalEvent}
        cropOptions={cropOptions}
        email={email}
        onClose={() => setModalOpen(false)}
        onSaved={(saved, isEdit) => {
          onCustomEventSaved(saved, isEdit);
          showToast(isEdit ? '일정이 수정되었습니다.' : '새 일정이 저장되었습니다.');
        }}
        onDeleted={(deletedId) => {
          onCustomEventDeleted(deletedId);
          showToast('일정이 삭제되었습니다.');
        }}
        onSwitchToEdit={() => setModalMode('edit')}
        onOpenRelatedCrop={onOpenRelatedCrop}
      />
    </div>
  );
};
