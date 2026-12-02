import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Calendar as CalendarIcon,
  List,
  Bell,
  CloudSun,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sprout,
  ChevronDown,
  ChevronUp,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  CustomFarmJournalEventRecord,
  FarmJournalCropOption,
  FarmJournalDayWeather,
  FarmJournalUnifiedEvent,
  addDaysYmd,
  buildMonthCalendarGrid,
  buildWeekCalendarGrid,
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
  weatherByDate?: Record<string, FarmJournalDayWeather>;
  onOpenCropScheduleTask: (ev: FarmJournalUnifiedEvent) => void;
  onOpenRelatedCrop?: (requestNo: string) => void;
  onNavigateAddCrop: () => void;
  onRequestLogin: () => void;
  onCustomEventSaved: (saved: CustomFarmJournalEventRecord, isEdit: boolean) => void;
  onCustomEventDeleted: (eventId: string) => void;
  onOpenMobileMenu?: () => void;
  onGoHome?: () => void;
}

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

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
  weatherByDate,
  onOpenCropScheduleTask,
  onOpenRelatedCrop,
  onNavigateAddCrop,
  onRequestLogin,
  onCustomEventSaved,
  onCustomEventDeleted,
  onOpenMobileMenu,
  onGoHome,
}) => {
  const todayKst = useMemo(() => getKstTodayYmd(), []);

  // 현재 표시 중인 연·월 (selectedDate 기준 동기화)
  const [viewYear, setViewYear] = useState<number>(() => {
    const m = /^(\d{4})-(\d{2})/.exec(selectedDate);
    return m ? Number(m[1]) : Number(todayKst.slice(0, 4));
  });
  const [viewMonth, setViewMonth] = useState<number>(() => {
    const m = /^(\d{4})-(\d{2})/.exec(selectedDate);
    return m ? Number(m[2]) : Number(todayKst.slice(5, 7));
  });

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [isMobileWeekCollapsed, setIsMobileWeekCollapsed] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pcPreviewEvent, setPcPreviewEvent] = useState<FarmJournalUnifiedEvent | null>(null);

  // 모달 상태
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail'>('create');
  const [modalEvent, setModalEvent] = useState<FarmJournalUnifiedEvent | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // 필터 칩 및 범례 동적 구성 (전체 · 등록 작물별 · 기타)
  const cropFilterItems = useMemo(() => {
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
    const etcTheme = resolveCropColorTheme('기타');
    list.push(etcTheme);
    return list;
  }, [cropOptions, unifiedEvents]);

  // 검색어 + 작물 필터 적용된 이벤트
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedEvents.filter((ev) => {
      if (activeFilterKey !== '전체' && ev.cropFilterKey !== activeFilterKey) {
        return false;
      }
      if (q) {
        const hay = [
          ev.title,
          ev.cropLabel,
          ev.subLocationLabel || '',
          ev.stageGroupName || '',
          ev.memo || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [unifiedEvents, activeFilterKey, searchQuery]);

  // 현재 달력 월 문자열 (YYYY-MM)
  const viewYm = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;

  // 월간 그리드 & 주간 그리드
  const monthCells = useMemo(() => buildMonthCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const weekCells = useMemo(() => buildWeekCalendarGrid(selectedDate), [selectedDate]);

  // 날짜별 이벤트 맵 (렌더링 성능 최적화)
  const eventsByDateMap = useMemo(() => {
    const map = new Map<string, FarmJournalUnifiedEvent[]>();
    const allGridDays = new Set<string>();
    monthCells.forEach((c) => allGridDays.add(c.ymd));
    weekCells.forEach((c) => allGridDays.add(c.ymd));
    allGridDays.add(selectedDate);

    allGridDays.forEach((ymd) => {
      const matched = filteredEvents.filter((ev) => isEventOnDate(ev, ymd));
      if (matched.length > 0) {
        map.set(ymd, matched);
      }
    });
    return map;
  }, [filteredEvents, monthCells, weekCells, selectedDate]);

  // 선택된 날짜의 일정 목록
  const selectedDateEvents = useMemo(() => {
    const list = eventsByDateMap.get(selectedDate) || [];
    // 정렬: 지연 -> 예정 -> 완료, 시간순
    const rank = (st: string) => (st === 'OVERDUE' ? 0 : st === 'PLANNED' ? 1 : 2);
    return [...list].sort((a, b) => {
      const rd = rank(a.status) - rank(b.status);
      if (rd !== 0) return rd;
      return String(a.eventTime || '99:99').localeCompare(String(b.eventTime || '99:99'));
    });
  }, [eventsByDateMap, selectedDate]);

  // 월별 타임라인 목록 (목록 뷰용)
  const currentMonthEvents = useMemo(() => {
    const lastDay = new Date(viewYear, viewMonth, 0).getDate();
    const monthStart = `${viewYm}-01`;
    const monthEnd = `${viewYm}-${String(lastDay).padStart(2, '0')}`;
    const q = searchQuery.trim();
    const list = filteredEvents.filter((ev) => {
      if (q) return true; // 검색 중이면 전체 기간 결과 표시
      const end = ev.endDate && ev.endDate >= ev.startDate ? ev.endDate : ev.startDate;
      return ev.startDate <= monthEnd && end >= monthStart;
    });
    return [...list].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [filteredEvents, viewYear, viewMonth, viewYm, searchQuery]);

  // 오늘 도래한 앱 내 알림 브리핑 대상
  const todayAlarmEvents = useMemo(() => {
    return unifiedEvents.filter((ev) => {
      if (ev.status === 'DONE') return false;
      if (!ev.alarmOption || ev.alarmOption === 'NONE') return false;
      if (ev.alarmOption === 'SAME_DAY_08') return ev.startDate === todayKst;
      if (ev.alarmOption === 'BEFORE_1D') return addDaysYmd(ev.startDate, -1) === todayKst;
      if (ev.alarmOption === 'BEFORE_3D') return addDaysYmd(ev.startDate, -3) === todayKst;
      return false;
    });
  }, [unifiedEvents, todayKst]);

  // 월 이동 핸들러
  const moveMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    const ny = dt.getUTCFullYear();
    const nm = dt.getUTCMonth() + 1;
    setViewYear(ny);
    setViewMonth(nm);
    const nextYm = `${ny}-${String(nm).padStart(2, '0')}`;
    if (!selectedDate.startsWith(nextYm)) {
      onSelectDate(`${nextYm}-01`);
    }
  };

  const handleGoToday = () => {
    const ty = Number(todayKst.slice(0, 4));
    const tm = Number(todayKst.slice(5, 7));
    setViewYear(ty);
    setViewMonth(tm);
    onSelectDate(todayKst);
  };

  const handleCellClick = (ymd: string) => {
    const cy = Number(ymd.slice(0, 4));
    const cm = Number(ymd.slice(5, 7));
    if (cy !== viewYear || cm !== viewMonth) {
      setViewYear(cy);
      setViewMonth(cm);
    }
    onSelectDate(ymd);
    setPcPreviewEvent(null);
  };

  const handleOpenCreateModal = () => {
    if (!isLoggedIn) {
      onRequestLogin();
      return;
    }
    setModalEvent(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const handleEventCardClick = (ev: FarmJournalUnifiedEvent, isPcDesktop = false) => {
    if (ev.source === 'CROP_SCHEDULE') {
      if (isPcDesktop) {
        setPcPreviewEvent(ev);
      } else {
        onOpenCropScheduleTask(ev);
      }
      return;
    }
    setModalEvent(ev);
    setModalMode('detail');
    setModalOpen(true);
  };

  const selectedDayWeather = weatherByDate?.[selectedDate];

  // 상태 배지 렌더러
  const renderStatusBadge = (ev: FarmJournalUnifiedEvent) => {
    if (ev.status === 'DONE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[12px] font-extrabold shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>완료</span>
        </span>
      );
    }
    if (ev.status === 'OVERDUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[12px] font-extrabold shrink-0">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>지연</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[12px] font-bold shrink-0">
        예정
      </span>
    );
  };

  // 일정 카드 렌더러
  const renderEventCard = (ev: FarmJournalUnifiedEvent, isPcDesktop = false) => {
    const isDone = ev.status === 'DONE';
    const isSelectedPreview = isPcDesktop && pcPreviewEvent?.id === ev.id;
    return (
      <button
        key={ev.id}
        type="button"
        onClick={() => handleEventCardClick(ev, isPcDesktop)}
        className={`w-full text-left rounded-[16px] border px-3.5 py-3 flex items-center justify-between gap-3 transition cursor-pointer active:scale-[0.99] ${
          isSelectedPreview
            ? 'border-[#0E712F] bg-[#F2FBF5] ring-2 ring-emerald-200'
            : isDone
              ? 'border-emerald-200/80 bg-[#F7FCF9] hover:bg-[#EFF8F2]'
              : ev.status === 'OVERDUE'
                ? 'border-rose-200 bg-rose-50/40 hover:bg-rose-50/70'
                : 'border-slate-200/90 bg-white hover:border-emerald-300 hover:bg-[#FAFDFB]'
        }`}
      >
        <div className="flex items-stretch gap-3 min-w-0 flex-1">
          {/* 좌측 작물 고유 컬러 바 */}
          <span
            className="w-1.5 rounded-full shrink-0 my-0.5"
            style={{ backgroundColor: ev.colorHex }}
          />
          <div className="min-w-0 flex-1">
            {/* 상단 작물명 + 다필지/단계 보조 라벨 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[12.5px] font-extrabold tracking-[-0.02em]"
                style={{ color: ev.colorHex }}
              >
                {ev.cropLabel}
              </span>
              {ev.subLocationLabel && (
                <span className="text-[11.5px] font-semibold text-slate-500 truncate">
                  · {ev.subLocationLabel}
                </span>
              )}
              {ev.source === 'CUSTOM_JOURNAL' && ev.eventCategory === 'CROP_WORK' && (
                <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[10.5px] font-extrabold">
                  수시
                </span>
              )}
            </div>

            {/* 일정명 */}
            <div
              className={`mt-0.5 text-[15.5px] font-black tracking-[-0.02em] leading-snug truncate ${
                isDone ? 'text-slate-600' : 'text-[#111827]'
              }`}
            >
              {ev.title}
            </div>

            {/* 메타 정보: 기간 / 시간 / 사진 / 작업일지 작성됨 */}
            {(ev.isMultiDay || ev.eventTime || ev.hasPhoto || ev.hasWorkLog) && (
              <div className="mt-1 flex items-center gap-2 text-[11.5px] font-semibold text-slate-500 flex-wrap">
                {ev.isMultiDay && (
                  <span className="inline-flex items-center gap-0.5 text-slate-600">
                    <CalendarIcon className="w-3 h-3" />
                    {formatShortMdRange(ev.startDate, ev.endDate)}
                  </span>
                )}
                {ev.eventTime && (
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="w-3 h-3" />
                    {ev.eventTime}
                  </span>
                )}
                {ev.hasPhoto && (
                  <span className="inline-flex items-center gap-0.5 text-emerald-700">
                    <Camera className="w-3 h-3" />
                    사진
                  </span>
                )}
                {ev.hasWorkLog && (
                  <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                    작업기록 있음
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 우측 상태 + 화살표 */}
        <div className="flex items-center gap-1.5 shrink-0">
          {renderStatusBadge(ev)}
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </div>
      </button>
    );
  };

  // 월간/주간 캘린더 셀 도트 & 기간 바 렌더러 (모바일)
  const renderMobileCalendarGrid = () => {
    const activeCells = isMobileWeekCollapsed ? weekCells : monthCells;
    return (
      <div className="rounded-[22px] border border-slate-200/90 bg-white px-3 pt-3 pb-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        {/* 월 네비게이션 + 주간 접기 토글 */}
        <div className="flex items-center justify-between px-1 pb-2.5">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            aria-label="이전 달"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[18px] font-black text-[#111827] tracking-[-0.03em]">
              {viewYear}년 {viewMonth}월
            </span>
            <button
              type="button"
              onClick={() => setIsMobileWeekCollapsed((v) => !v)}
              className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>{isMobileWeekCollapsed ? '월간 펼치기' : '주간 접기'}</span>
              {isMobileWeekCollapsed ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronUp className="w-3 h-3" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label="다음 달"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 text-center pb-1.5 border-b border-slate-100">
          {WEEKDAY_LABELS.map((w, idx) => (
            <div
              key={w}
              className={`text-[12.5px] font-extrabold ${
                idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* 날짜 셀 */}
        <div className="grid grid-cols-7 gap-y-1 pt-1.5">
          {activeCells.map((cell) => {
            const dayEvents = eventsByDateMap.get(cell.ymd) || [];
            const isSelected = cell.ymd === selectedDate;
            const isToday = cell.ymd === todayKst;
            const multiDayEvents = dayEvents.filter((e) => e.isMultiDay);

            // 작물별 고유 도트 (최대 4개)
            const uniqueDots: Array<{ color: string; allDone: boolean }> = [];
            const seenKey = new Set<string>();
            for (const ev of dayEvents) {
              if (!seenKey.has(ev.cropFilterKey)) {
                seenKey.add(ev.cropFilterKey);
                const sameCropEvents = dayEvents.filter((x) => x.cropFilterKey === ev.cropFilterKey);
                uniqueDots.push({
                  color: ev.colorHex,
                  allDone: sameCropEvents.every((x) => x.status === 'DONE'),
                });
              }
              if (uniqueDots.length >= 4) break;
            }

            return (
              <button
                key={cell.ymd}
                type="button"
                onClick={() => handleCellClick(cell.ymd)}
                className={`relative min-h-[50px] rounded-[13px] py-1 px-0.5 flex flex-col items-center justify-start transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#0E712F] text-white shadow-[0_3px_10px_rgba(14,113,47,0.28)]'
                    : isToday
                      ? 'bg-[#EAF7EE] ring-[1.5px] ring-[#0E712F] text-[#0E712F]'
                      : cell.inCurrentMonth
                        ? 'hover:bg-slate-100/80 text-[#111827]'
                        : 'text-slate-300'
                }`}
              >
                <span
                  className={`text-[14px] leading-tight ${
                    isSelected || isToday ? 'font-black' : 'font-bold'
                  } ${
                    !isSelected && !isToday && cell.inCurrentMonth
                      ? cell.dayOfWeek === 0
                        ? 'text-rose-500'
                        : cell.dayOfWeek === 6
                          ? 'text-blue-600'
                          : 'text-[#111827]'
                      : ''
                  }`}
                >
                  {cell.dayNum}
                </span>

                {/* 기간 일정 얇은 연속 바 */}
                {multiDayEvents.length > 0 && (
                  <div className="w-full px-1 mt-0.5 flex flex-col gap-[2px]">
                    {multiDayEvents.slice(0, 1).map((me) => (
                      <span
                        key={me.id}
                        className="block h-[3px] w-full rounded-full"
                        style={{
                          backgroundColor: isSelected ? 'rgba(255,255,255,0.85)' : me.colorHex,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* 작물별 컬러 도트 (고시인성 6px, 완료=속빈 점 / 미완료=채움 점) */}
                {uniqueDots.length > 0 && (
                  <div className="mt-1 flex items-center justify-center gap-[3px]">
                    {uniqueDots.map((dot, idx) => (
                      <span
                        key={idx}
                        className="w-[6px] h-[6px] rounded-full"
                        style={
                          isSelected
                            ? {
                                backgroundColor: dot.allDone ? 'transparent' : '#FFFFFF',
                                border: '1.5px solid #FFFFFF',
                              }
                            : {
                                backgroundColor: dot.allDone ? 'transparent' : dot.color,
                                border: `1.5px solid ${dot.color}`,
                              }
                        }
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // 월간 타임라인 목록 뷰 (모바일/PC 공용)
  const renderTimelineListView = (isPcDesktop = false) => {
    if (currentMonthEvents.length === 0) {
      return (
        <div className="rounded-[20px] border border-dashed border-[#B7CFC0] bg-[#F9FBF9] p-8 text-center space-y-2.5">
          <div className="text-[16px] font-black text-slate-800">
            {searchQuery.trim()
              ? `'${searchQuery.trim()}' 검색 결과가 없습니다`
              : `${viewYear}년 ${viewMonth}월에 등록된 영농일정이 없습니다`}
          </div>
          <p className="text-[13.5px] font-medium text-slate-500">
            새로운 기타 영농일정이나 수시 농작업을 추가해 보세요.
          </p>
        </div>
      );
    }

    // 날짜별 그룹화
    const grouped = new Map<string, FarmJournalUnifiedEvent[]>();
    currentMonthEvents.forEach((ev) => {
      const k = ev.startDate;
      const arr = grouped.get(k) || [];
      arr.push(ev);
      grouped.set(k, arr);
    });

    return (
      <div className="space-y-4">
        {Array.from(grouped.entries()).map(([ymd, items]) => (
          <div key={ymd} className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-[14.5px] font-black text-[#111827]">
                  {formatKoreanMonthDay(ymd)}
                </span>
                {ymd === todayKst && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                    오늘
                  </span>
                )}
              </div>
              <span className="text-[12.5px] font-bold text-slate-500">{items.length}건</span>
            </div>
            <div className="space-y-2">
              {items.map((ev) => renderEventCard(ev, isPcDesktop))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full">
      {/* 저장/삭제 토스트 */}
      {toastMsg && (
        <div className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[80] px-4 py-2.5 rounded-full bg-[#111827] text-white text-[13.5px] font-bold shadow-xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* ==================== [모바일 전용 세로 레이아웃: 첨부 시안 1:1 + 보강 반영] ==================== */}
      <div className="lg:hidden min-h-[100dvh] bg-[#F7F9F8] pb-[180px]">
        {/* 상단 헤더 */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {onGoHome && (
                <button
                  type="button"
                  onClick={onGoHome}
                  aria-label="홈으로"
                  className="w-9 h-9 rounded-full bg-[#F3F6F4] hover:bg-[#E7EFEA] flex items-center justify-center text-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <div className="flex items-center gap-2">
                <span className="px-3.5 py-1.5 rounded-full bg-[#0E712F] text-white text-[16px] font-black tracking-[-0.03em] shadow-xs">
                  영농일지
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleGoToday}
                className="px-2.5 h-8 rounded-full bg-[#EFF6F1] border border-[#CBE4D3] text-[#0E712F] text-[12px] font-extrabold cursor-pointer"
              >
                오늘
              </button>
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'calendar' ? 'list' : 'calendar'))}
                aria-label="보기 방식 전환"
                className="w-8 h-8 rounded-full bg-[#F3F6F4] text-slate-700 flex items-center justify-center cursor-pointer"
              >
                {viewMode === 'calendar' ? (
                  <List className="w-4 h-4" />
                ) : (
                  <CalendarIcon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen((v) => !v);
                  if (isSearchOpen) setSearchQuery('');
                }}
                aria-label="일정 검색"
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                  isSearchOpen ? 'bg-[#0E712F] text-white' : 'bg-[#F3F6F4] text-slate-700'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
              {onOpenMobileMenu && (
                <button
                  type="button"
                  onClick={onOpenMobileMenu}
                  aria-label="전체 메뉴"
                  className="w-8 h-8 rounded-full bg-[#F3F6F4] text-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                    <path
                      d="M4 6.5H20M4 12H20M4 17.5H20"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* 검색 바 (토글 시 표시) */}
          {isSearchOpen && (
            <div className="mt-2.5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="일정명, 작물명, 메모로 검색..."
                className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#F3F6F4] border border-slate-200 focus:bg-white focus:border-[#0E712F] outline-none text-[14px] font-semibold text-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="px-3.5 pt-3 space-y-3">
          {/* 비로그인 안내 배너 */}
          {!isLoggedIn && (
            <div className="rounded-[18px] bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between gap-3">
              <div className="text-[13px] font-bold text-emerald-950 leading-snug">
                로그인하시면 내 모든 재배작물 일정과 작업기록이 영농일지에 자동 연동됩니다.
              </div>
              <button
                type="button"
                onClick={onRequestLogin}
                className="px-3.5 py-2 rounded-full bg-[#0E712F] text-white text-[12.5px] font-extrabold shrink-0 cursor-pointer"
              >
                로그인
              </button>
            </div>
          )}

          {/* 앱 내 알림 브리핑 배너 */}
          {todayAlarmEvents.length > 0 && (
            <div className="rounded-[16px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div className="text-[13px] font-bold text-amber-950 leading-snug">
                오늘 알림 일정 {todayAlarmEvents.length}건:{' '}
                {todayAlarmEvents
                  .slice(0, 2)
                  .map((e) => e.title)
                  .join(', ')}
                {todayAlarmEvents.length > 2 ? ` 외 ${todayAlarmEvents.length - 2}건` : ''}
              </div>
            </div>
          )}

          {/* 작물별 필터 바 (전체 · 배추 · 오이 · 마늘 · 기타) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => onChangeFilterKey('전체')}
              className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-extrabold whitespace-nowrap border transition cursor-pointer ${
                activeFilterKey === '전체'
                  ? 'bg-[#0E712F] text-white border-[#0E712F] shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              전체
            </button>
            {cropFilterItems.map((item) => {
              const isSelected = activeFilterKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onChangeFilterKey(item.key)}
                  className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-extrabold whitespace-nowrap border inline-flex items-center gap-1.5 transition cursor-pointer ${
                    isSelected
                      ? 'text-white shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: item.hex, borderColor: item.hex }
                      : undefined
                  }
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: isSelected ? '#FFFFFF' : item.hex }}
                  />
                  <span>{item.key}</span>
                </button>
              );
            })}
          </div>

          {viewMode === 'list' || searchQuery.trim() ? (
            renderTimelineListView(false)
          ) : (
            <>
              {/* 월간/주간 캘린더 */}
              {renderMobileCalendarGrid()}

              {/* 작물별 컬러 범례 */}
              <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                  {cropFilterItems.map((item) => (
                    <div
                      key={item.key}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-slate-700"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.hex }}
                      />
                      <span>{item.key}</span>
                    </div>
                  ))}
                </div>
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-500" /> 예정
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full border-[1.5px] border-slate-500" /> 완료
                  </span>
                </div>
              </div>

              {/* 구분선 + 선택 날짜 헤더 & 날씨 요약 */}
              <div className="pt-2 border-t border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[18px] font-black text-[#111827] tracking-[-0.03em]">
                      {formatKoreanMonthDay(selectedDate)}
                    </h2>
                    {selectedDayWeather && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11.5px] font-bold">
                        <CloudSun className="w-3.5 h-3.5" />
                        <span>{selectedDayWeather.summary}</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[14px] font-extrabold text-slate-500 shrink-0">
                    {selectedDateEvents.length}건
                  </span>
                </div>

                {/* 일정 목록 */}
                {isLoadingEvents ? (
                  <div className="rounded-[18px] bg-white border border-slate-200 p-6 text-center text-[13.5px] font-semibold text-slate-500">
                    등록된 모든 작물의 영농일정을 불러오는 중입니다...
                  </div>
                ) : selectedDateEvents.length === 0 ? (
                  <div className="rounded-[18px] border border-dashed border-[#B7CFC0] bg-white p-5 text-center space-y-2.5">
                    <div className="text-[14.5px] font-extrabold text-slate-700">
                      선택한 날짜에 등록된 일정이 없습니다.
                    </div>
                    {isLoggedIn && cropOptions.length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-[12.5px] font-medium text-slate-500">
                          재배작물을 추가하면 모든 생육단계 일정이 영농일지에 자동 연동됩니다.
                        </p>
                        <button
                          type="button"
                          onClick={onNavigateAddCrop}
                          className="px-4 py-2 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[13px] font-extrabold cursor-pointer"
                        >
                          + 재배작물 추가하기
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="px-4 py-2 rounded-full bg-[#EFF6F1] hover:bg-[#E1EFE6] text-[#0E712F] text-[13px] font-extrabold cursor-pointer"
                      >
                        + 이 날짜에 일정 추가하기
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDateEvents.map((ev) => renderEventCard(ev, false))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* 모바일 하단 고정 '+ 일정 추가' 풀와이드 그린 버튼 (하단 5탭 네비게이션 바 바로 위에 배치하여 겹침 방지) */}
        <div
          className="fixed inset-x-0 z-30 bg-[#F7F9F8]/95 backdrop-blur-xs border-t border-slate-200/70 px-4 py-2.5 lg:hidden"
          style={{ bottom: 'calc(94px + env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="w-full h-[50px] rounded-[16px] bg-[#0E712F] hover:bg-[#0B5D26] active:scale-[0.99] text-white font-black text-[16.5px] tracking-[-0.02em] inline-flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(14,113,47,0.28)] cursor-pointer transition"
          >
            <Plus className="w-5 h-5 stroke-[2.8]" />
            <span>일정 추가</span>
          </button>
        </div>
      </div>

      {/* ==================== [PC / 태블릿 전용 좌·우 2단 통합 영농 캘린더] ==================== */}
      <div className="hidden lg:block space-y-5">
        {/* 상단 타이틀 + 필터 + 검색 + 뷰 전환 + 일정 추가 */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0E712F] text-white flex items-center justify-center shadow-xs">
                <CalendarIcon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-[22px] font-black text-[#111827] tracking-[-0.03em]">
                  영농일지 (농장 통합 캘린더)
                </h1>
                <p className="text-[13px] font-semibold text-slate-500">
                  모든 재배작물의 생육일정·작업기록 자동 연동 및 농기계 수리·구입·출하 등 농장 전체 일정을 한눈에 관리합니다.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* 키워드 검색 */}
              <div className="relative w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="일정·작물·메모 검색"
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0E712F] outline-none text-[13.5px] font-semibold"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* 캘린더 / 목록 전환 */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`px-3 h-9 rounded-lg text-[13px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    viewMode === 'calendar'
                      ? 'bg-white text-[#0E712F] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>캘린더</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 h-9 rounded-lg text-[13px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    viewMode === 'list' ? 'bg-white text-[#0E712F] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span>목록</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="h-10 px-4 rounded-xl bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14px] font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition"
              >
                <Plus className="w-4 h-4 stroke-[2.6]" />
                <span>일정 추가</span>
              </button>
            </div>
          </div>

          {/* 작물별 필터 바 & 알림 브리핑 */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onChangeFilterKey('전체')}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-extrabold border transition cursor-pointer ${
                  activeFilterKey === '전체'
                    ? 'bg-[#0E712F] text-white border-[#0E712F]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                전체
              </button>
              {cropFilterItems.map((item) => {
                const isSelected = activeFilterKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onChangeFilterKey(item.key)}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-extrabold border inline-flex items-center gap-1.5 transition cursor-pointer ${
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

            {todayAlarmEvents.length > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[12.5px] font-bold">
                <Bell className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  오늘 알림 {todayAlarmEvents.length}건 ({todayAlarmEvents[0].title}
                  {todayAlarmEvents.length > 1 ? ` 외 ${todayAlarmEvents.length - 1}건` : ''})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 비로그인 안내 */}
        {!isLoggedIn && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex items-center justify-between gap-4">
            <div className="text-[14.5px] font-bold text-emerald-950">
              로그인하시면 등록된 모든 재배작물의 생육일정과 작업기록이 영농일지 캘린더에 자동으로 연동됩니다.
            </div>
            <button
              type="button"
              onClick={onRequestLogin}
              className="px-5 py-2.5 rounded-xl bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14px] font-extrabold cursor-pointer shrink-0"
            >
              로그인하기
            </button>
          </div>
        )}

        {/* 본문: 목록 뷰 또는 좌(캘린더) · 우(선택일 상세) 2단 분할 */}
        {viewMode === 'list' || searchQuery.trim() ? (
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6">
            {renderTimelineListView(true)}
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-5 items-start">
            {/* 좌측 7컬럼: 넓은 월간 캘린더 */}
            <div className="col-span-7 xl:col-span-8 rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5">
              {/* 월 네비게이션 */}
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
                  className="px-3.5 py-1.5 rounded-xl bg-[#EFF6F1] hover:bg-[#E1EFE6] border border-[#CBE4D3] text-[#0E712F] text-[13px] font-extrabold cursor-pointer"
                >
                  오늘 ({todayKst.slice(5).replace('-', '/')})
                </button>
              </div>

              {/* 요일 헤더 */}
              <div className="grid grid-cols-7 border-y border-slate-200 bg-slate-50/80">
                {WEEKDAY_LABELS.map((w, idx) => (
                  <div
                    key={w}
                    className={`py-2.5 text-center text-[13px] font-extrabold ${
                      idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-blue-600' : 'text-slate-600'
                    }`}
                  >
                    {w}
                  </div>
                ))}
              </div>

              {/* 날짜 그리드 */}
              <div className="grid grid-cols-7 border-l border-slate-200">
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDateMap.get(cell.ymd) || [];
                  const isSelected = cell.ymd === selectedDate;
                  const isToday = cell.ymd === todayKst;
                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      onClick={() => handleCellClick(cell.ymd)}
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
                                    ? 'text-rose-500 font-bold'
                                    : cell.dayOfWeek === 6
                                      ? 'text-blue-600 font-bold'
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

                      {/* 셀 내 짧은 일정 칩 (최대 3개 미리보기) */}
                      <div className="w-full space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <div
                            key={ev.id}
                            className="px-1.5 py-0.5 rounded-md text-[11px] font-bold truncate flex items-center gap-1"
                            style={{
                              backgroundColor: ev.status === 'DONE' ? '#ECFDF5' : ev.softBgHex,
                              color: ev.status === 'DONE' ? '#047857' : ev.colorHex,
                              borderLeft: `3px solid ${ev.colorHex}`,
                            }}
                          >
                            {ev.status === 'DONE' && <span>✓</span>}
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

            {/* 우측 5컬럼: 선택 날짜 일정 목록 + 연동 재배작업 요약 프리뷰 */}
            <div className="col-span-5 xl:col-span-4 space-y-4 sticky top-20">
              <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[19px] font-black text-[#111827] tracking-[-0.03em]">
                      {formatKoreanMonthDay(selectedDate)}
                    </div>
                    {selectedDayWeather && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-bold text-sky-700">
                        <CloudSun className="w-4 h-4" />
                        <span>{selectedDayWeather.summary}</span>
                      </div>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[13px] font-extrabold">
                    총 {selectedDateEvents.length}건
                  </span>
                </div>

                {isLoadingEvents ? (
                  <div className="py-10 text-center text-[13.5px] font-semibold text-slate-500">
                    일정을 불러오는 중입니다...
                  </div>
                ) : selectedDateEvents.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#B7CFC0] bg-[#F9FBF9] p-6 text-center space-y-3">
                    <div className="text-[15px] font-extrabold text-slate-700">
                      선택한 날짜에 등록된 일정이 없습니다.
                    </div>
                    {isLoggedIn && cropOptions.length === 0 ? (
                      <button
                        type="button"
                        onClick={onNavigateAddCrop}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-[13px] font-extrabold cursor-pointer"
                      >
                        + 재배작물 추가하기
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="px-4 py-2 rounded-xl bg-[#EFF6F1] hover:bg-[#E1EFE6] text-[#0E712F] text-[13.5px] font-extrabold cursor-pointer"
                      >
                        + 이 날짜에 일정 추가하기
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-0.5">
                    {selectedDateEvents.map((ev) => renderEventCard(ev, true))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="w-full h-11 rounded-xl bg-[#0E712F] hover:bg-[#0B5D26] text-white text-[14.5px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition"
                >
                  <Plus className="w-4 h-4 stroke-[2.6]" />
                  <span>{formatKoreanMonthDay(selectedDate)} 일정 추가</span>
                </button>
              </div>

              {/* PC 전용: 연동 재배작업 요약 프리뷰 카드 (바로 이동 가능) */}
              {pcPreviewEvent && pcPreviewEvent.source === 'CROP_SCHEDULE' && (
                <div className="rounded-3xl bg-[#F4FAF6] border border-emerald-200 shadow-xs p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-emerald-800">
                      <Sprout className="w-4 h-4" />
                      <span>자동 연동 재배작업 요약</span>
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
                    onClick={() => onOpenCropScheduleTask(pcPreviewEvent)}
                    className="w-full h-11 rounded-xl bg-white hover:bg-emerald-600 hover:text-white border border-emerald-600 text-emerald-800 text-[14px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <span>재배일정 상세·작업일지 열기</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 일정 추가 / 수정 / 상세 모달 */}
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
          showToast(isEdit ? '영농일정이 수정되었습니다.' : '새 영농일정이 등록되었습니다.');
        }}
        onDeleted={(deletedId) => {
          onCustomEventDeleted(deletedId);
          showToast('영농일정이 삭제되었습니다.');
        }}
        onSwitchToEdit={() => setModalMode('edit')}
        onOpenRelatedCrop={onOpenRelatedCrop}
      />
    </div>
  );
};
