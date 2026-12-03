import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  FileText,
  Palette,
  Check,
  Trash2,
  Edit3,
  AlertCircle,
  Sprout,
  Camera,
  Clock,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  CALENDAR_PICKER_COLORS,
  CustomFarmJournalEventRecord,
  FarmJournalCropOption,
  FarmJournalUnifiedEvent,
  buildMonthCalendarGrid,
  formatDotDateWithWeekday,
  formatKoreanAmPmTime,
  parseCustomExtraMeta,
  resolveSoftBgFromHex,
} from '../types/farmJournal';

interface FarmJournalEventModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit' | 'detail';
  defaultDateYmd: string;
  initialEvent: FarmJournalUnifiedEvent | null;
  cropOptions: FarmJournalCropOption[];
  email: string;
  onClose: () => void;
  onSaved: (saved: CustomFarmJournalEventRecord, isEdit: boolean) => void;
  onDeleted: (eventId: string) => void;
  onSwitchToEdit: () => void;
  onOpenRelatedCrop?: (requestNo: string) => void;
}

export const FarmJournalEventModal: React.FC<FarmJournalEventModalProps> = ({
  isOpen,
  mode,
  defaultDateYmd,
  initialEvent,
  cropOptions,
  email,
  onClose,
  onSaved,
  onDeleted,
  onSwitchToEdit,
  onOpenRelatedCrop,
}) => {
  const [title, setTitle] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);
  const [startDate, setStartDate] = useState(defaultDateYmd);
  const [endDate, setEndDate] = useState(defaultDateYmd);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [memo, setMemo] = useState('');
  const [selectedColorHex, setSelectedColorHex] = useState('#0E712F');
  const [relatedRequestNo, setRelatedRequestNo] = useState('');
  const [status, setStatus] = useState<'PLANNED' | 'DONE'>('PLANNED');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('');

  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 크로스플랫폼 인라인 날짜/시간 피커 상태 (모바일·PC·WebView 100% 동작 보장)
  const [activePicker, setActivePicker] = useState<
    null | 'start_date' | 'end_date' | 'start_time' | 'end_time'
  >(null);
  const [pickerYear, setPickerYear] = useState<number>(() => Number(defaultDateYmd.slice(0, 4)) || 2026);
  const [pickerMonth, setPickerMonth] = useState<number>(() => Number(defaultDateYmd.slice(5, 7)) || 12);

  const pickerMonthCells = useMemo(
    () => buildMonthCalendarGrid(pickerYear, pickerMonth),
    [pickerYear, pickerMonth]
  );

  const openDatePicker = (which: 'start_date' | 'end_date') => {
    if (activePicker === which) {
      setActivePicker(null);
      return;
    }
    const base = which === 'start_date' ? startDate : endDate || startDate;
    const m = /^(\d{4})-(\d{2})/.exec(base);
    if (m) {
      setPickerYear(Number(m[1]));
      setPickerMonth(Number(m[2]));
    }
    setActivePicker(which);
  };

  const openTimePicker = (which: 'start_time' | 'end_time') => {
    setActivePicker((prev) => (prev === which ? null : which));
  };

  const parseHhMm = (val: string) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(val || '09:00').trim());
    const h24 = m ? Math.min(23, Math.max(0, Number(m[1]))) : 9;
    const min = m ? Math.min(59, Math.max(0, Number(m[2]))) : 0;
    const isPm = h24 >= 12;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return { h24, h12, min, isPm };
  };

  const composeHhMm = (isPm: boolean, h12: number, min: number) => {
    let h24 = h12 % 12;
    if (isPm) h24 += 12;
    return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };

  const addOneHourHhMm = (hhmm: string) => {
    const { h24, min } = parseHhMm(hhmm);
    const nextH = Math.min(23, h24 + 1);
    return `${String(nextH).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setIsConfirmingDelete(false);
    setActivePicker(null);

    if (mode === 'create') {
      setTitle('');
      setIsAllDay(false);
      setStartDate(defaultDateYmd);
      setEndDate(defaultDateYmd);
      setStartTime('09:00');
      setEndTime('10:00');
      setLocation('');
      setMemo('');
      setSelectedColorHex('#0E712F');
      setRelatedRequestNo('');
      setStatus('PLANNED');
      setPhotoUrl('');
      setPhotoName('');
      return;
    }

    const rec = initialEvent?.customRecord;
    if (rec) {
      const meta = parseCustomExtraMeta(rec.extra_meta_json);
      setTitle(rec.title || initialEvent?.title || '');
      const hasTime = Boolean(rec.event_time && rec.event_time.trim());
      setIsAllDay(meta.is_all_day !== undefined ? Boolean(meta.is_all_day) : !hasTime);
      setStartDate(rec.start_date || defaultDateYmd);
      setEndDate(rec.end_date && rec.end_date >= rec.start_date ? rec.end_date : rec.start_date || defaultDateYmd);
      setStartTime(rec.event_time || '09:00');
      setEndTime(meta.end_time || '10:00');
      setLocation(meta.location || '');
      setMemo(rec.memo || '');
      setSelectedColorHex(meta.color_hex || initialEvent?.colorHex || '#F59E0B');
      setRelatedRequestNo(rec.related_request_no || '');
      setStatus(rec.status === 'DONE' ? 'DONE' : 'PLANNED');
      setPhotoUrl(rec.photo_url || '');
      setPhotoName(rec.photo_name || '');

      if (rec.event_id && !rec.photo_url && rec.has_photo) {
        setIsLoadingDetail(true);
        fetch(`/api/farm-journal/events/${encodeURIComponent(rec.event_id)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data?.ok && data.event) {
              setPhotoUrl(String(data.event.photo_url || ''));
              setPhotoName(String(data.event.photo_name || ''));
            }
          })
          .catch(() => {})
          .finally(() => setIsLoadingDetail(false));
      }
    }
  }, [isOpen, mode, defaultDateYmd, initialEvent]);

  if (!isOpen) return null;

  const handlePhotoChange = (file: File | undefined) => {
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 640;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            setPhotoUrl(canvas.toDataURL('image/jpeg', 0.78));
            return;
          }
        } catch {
          // fallback
        }
        setPhotoUrl(rawUrl);
      };
      img.onerror = () => setPhotoUrl(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg('일정 제목을 입력해 주세요.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setErrorMsg('시작 날짜를 올바르게 선택해 주세요.');
      return;
    }
    const safeEndDate = endDate && endDate >= startDate ? endDate : startDate;

    const pickedCrop = cropOptions.find((c) => c.request_no === relatedRequestNo);
    const cropSnapshot = pickedCrop
      ? pickedCrop.cropName
      : initialEvent?.customRecord?.related_crop_name_snapshot &&
          relatedRequestNo === initialEvent?.customRecord?.related_request_no
        ? initialEvent.customRecord.related_crop_name_snapshot
        : '';
    const farmlandSnapshot = pickedCrop
      ? [pickedCrop.farmlandTitle, pickedCrop.cultivarName].filter(Boolean).join(' · ')
      : initialEvent?.customRecord?.related_farmland_snapshot &&
          relatedRequestNo === initialEvent?.customRecord?.related_request_no
        ? initialEvent.customRecord.related_farmland_snapshot
        : '';

    const extraMeta = {
      is_all_day: isAllDay,
      end_time: isAllDay ? '' : endTime,
      location: location.trim(),
      color_hex: selectedColorHex,
    };

    const payload = {
      email,
      title: trimmedTitle,
      event_category: relatedRequestNo ? 'CROP_WORK' : 'GENERAL',
      related_request_no: relatedRequestNo,
      related_crop_name_snapshot: cropSnapshot,
      related_farmland_snapshot: farmlandSnapshot,
      start_date: startDate,
      end_date: safeEndDate > startDate ? safeEndDate : '',
      event_time: isAllDay ? '' : startTime,
      alarm_option: 'NONE',
      status,
      memo: memo.trim(),
      photo_url: photoUrl,
      photo_name: photoName,
      extra_meta_json: JSON.stringify(extraMeta),
    };

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const isEdit = mode === 'edit' && Boolean(initialEvent?.customRecord?.event_id);
      const url = isEdit
        ? `/api/farm-journal/events/${encodeURIComponent(initialEvent!.customRecord!.event_id)}`
        : '/api/farm-journal/events';
      const resp = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !data?.event) {
        setErrorMsg(data?.error || '일정 저장 중 오류가 발생했습니다.');
        return;
      }
      onSaved(data.event as CustomFarmJournalEventRecord, isEdit);
      onClose();
    } catch {
      setErrorMsg('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDoneQuick = async () => {
    const evId = initialEvent?.customRecord?.event_id;
    if (!evId) return;
    const nextStatus: 'PLANNED' | 'DONE' = status === 'DONE' ? 'PLANNED' : 'DONE';
    setIsSubmitting(true);
    try {
      const resp = await fetch(`/api/farm-journal/events/${encodeURIComponent(evId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await resp.json();
      if (resp.ok && data?.ok && data?.event) {
        setStatus(nextStatus);
        onSaved(data.event as CustomFarmJournalEventRecord, true);
      }
    } catch {
      setErrorMsg('상태 변경 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    const evId = initialEvent?.customRecord?.event_id;
    if (!evId) return;
    setIsSubmitting(true);
    try {
      const resp = await fetch(`/api/farm-journal/events/${encodeURIComponent(evId)}`, {
        method: 'DELETE',
      });
      const data = await resp.json();
      if (resp.ok && data?.ok) {
        onDeleted(evId);
        onClose();
      } else {
        setErrorMsg(data?.error || '삭제 중 오류가 발생했습니다.');
      }
    } catch {
      setErrorMsg('삭제 요청 중 네트워크 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-stretch sm:items-center justify-center bg-slate-900/50 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full h-full sm:h-auto sm:max-w-[520px] sm:max-h-[92dvh] bg-white sm:rounded-[26px] shadow-2xl flex flex-col overflow-hidden">
        {/* 상단 진한 그린 헤더 (첨부 이미지 2 1:1 스타일) */}
        <div
          className="bg-[#0E712F] text-white px-4 h-[58px] flex items-center justify-between gap-3 shrink-0"
          style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="뒤로가기"
              className="w-9 h-9 -ml-1 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer transition shrink-0"
            >
              <ArrowLeft className="w-6 h-6 stroke-[2.3]" />
            </button>
            <h2 className="text-[20px] font-extrabold tracking-[-0.02em] truncate">
              {mode === 'create'
                ? '일정 추가'
                : mode === 'edit'
                  ? '일정 수정'
                  : '일정 상세'}
            </h2>
          </div>

          {mode === 'detail' && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onSwitchToEdit}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[13px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>수정</span>
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingDelete((v) => !v)}
                aria-label="삭제"
                className="w-9 h-9 rounded-full hover:bg-white/15 text-white flex items-center justify-center cursor-pointer transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-white">
          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[13.5px] font-bold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'detail' && initialEvent ? (
            <div className="space-y-4">
              {/* 상단 컬러 배지 & 제목 */}
              <div className="rounded-[18px] border border-slate-200/90 bg-white p-4 space-y-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-[12.5px] font-extrabold text-white"
                      style={{ backgroundColor: selectedColorHex }}
                    >
                      {initialEvent.cropLabel || '기타'}
                    </span>
                    <span className="text-[12px] font-bold text-slate-500">
                      직접 등록 일정
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[12px] font-extrabold ${
                      status === 'DONE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {status === 'DONE' ? '✓ 완료' : '예정'}
                  </span>
                </div>

                <h3 className="text-[21px] font-black text-[#111827] leading-snug break-keep">
                  {title}
                </h3>

                {initialEvent.subLocationLabel && (
                  <div className="text-[13.5px] font-semibold text-emerald-800 flex items-center gap-1.5">
                    <Sprout className="w-4 h-4 shrink-0" />
                    <span>{initialEvent.subLocationLabel}</span>
                  </div>
                )}
              </div>

              {/* 일시 카드 */}
              <div className="rounded-[18px] border border-slate-200/90 bg-[#FAFBF9] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[14.5px] font-extrabold text-slate-800">
                    <Calendar className="w-4 h-4 text-[#0E712F]" />
                    <span>일시</span>
                  </div>
                  {isAllDay && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#0E712F] text-[12px] font-extrabold">
                      하루 종일
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <div className="rounded-[14px] bg-white border border-slate-200 px-3 py-2.5 text-center">
                    <div className="text-[13.5px] font-bold text-slate-900">
                      {formatDotDateWithWeekday(startDate)}
                    </div>
                    {!isAllDay && (
                      <div className="mt-1 text-[13.5px] font-extrabold text-[#0E712F] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatKoreanAmPmTime(startTime)}</span>
                      </div>
                    )}
                  </div>
                  <span className="text-slate-400 font-bold">~</span>
                  <div className="rounded-[14px] bg-white border border-slate-200 px-3 py-2.5 text-center">
                    <div className="text-[13.5px] font-bold text-slate-900">
                      {formatDotDateWithWeekday(endDate || startDate)}
                    </div>
                    {!isAllDay && (
                      <div className="mt-1 text-[13.5px] font-extrabold text-slate-700 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatKoreanAmPmTime(endTime || startTime)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 장소 */}
              <div className="rounded-[16px] border border-slate-200/90 bg-white px-4 py-3.5 flex items-center gap-3">
                <MapPin className="w-5 h-5 text-slate-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold text-slate-400">장소</div>
                  <div className="text-[15px] font-semibold text-slate-900 break-keep">
                    {location || '입력된 장소가 없습니다.'}
                  </div>
                </div>
              </div>

              {/* 메모 */}
              <div className="rounded-[16px] border border-slate-200/90 bg-white p-4 space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-extrabold text-slate-500">
                  <FileText className="w-4 h-4 text-slate-700" />
                  <span>메모</span>
                </div>
                <p className="text-[15px] font-medium text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {memo || '작성된 메모가 없습니다.'}
                </p>
              </div>

              {/* 첨부 사진 */}
              {(photoUrl || isLoadingDetail) && (
                <div className="rounded-[16px] border border-slate-200/90 bg-white p-4 space-y-2">
                  <div className="text-[13px] font-extrabold text-slate-500 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#0E712F]" />
                    <span>첨부 사진</span>
                  </div>
                  {isLoadingDetail ? (
                    <div className="h-36 rounded-xl bg-slate-100 animate-pulse flex items-center justify-center text-[13px] font-semibold text-slate-500">
                      사진을 불러오는 중입니다...
                    </div>
                  ) : (
                    <img
                      src={photoUrl}
                      alt={photoName || title}
                      className="w-full max-h-[280px] object-contain rounded-xl bg-slate-50 border border-slate-200"
                    />
                  )}
                </div>
              )}

              {/* 연결된 작물 바로가기 */}
              {relatedRequestNo &&
                cropOptions.some((c) => c.request_no === relatedRequestNo) &&
                onOpenRelatedCrop && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRelatedCrop(relatedRequestNo);
                    }}
                    className="w-full py-3 px-4 rounded-2xl border border-emerald-200 text-[#0E712F] text-[14px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    style={{ backgroundColor: resolveSoftBgFromHex('#0E712F') }}
                  >
                    <Sprout className="w-4 h-4" />
                    <span>연결된 작물 재배관리로 이동 →</span>
                  </button>
                )}

              {/* 삭제 확인 박스 */}
              {isConfirmingDelete && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-3">
                  <div className="text-[14.5px] font-extrabold text-rose-800">
                    이 일정을 삭제하시겠습니까?
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsConfirmingDelete(false)}
                      className="py-2.5 rounded-full bg-white border border-slate-300 text-slate-700 text-[14px] font-bold cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDeleteConfirm}
                      className="py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[14px] font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {isSubmitting ? '삭제 중...' : '삭제 확인'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="farm-journal-event-form" onSubmit={handleSubmit} className="space-y-3.5">
              {/* 1) 제목 입력 박스 (첨부 이미지 2 상단) */}
              <div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="제목"
                  className="w-full h-[56px] px-4 rounded-[16px] border border-slate-200 focus:border-[#0E712F] focus:ring-2 focus:ring-emerald-100 outline-none text-[18px] font-bold text-[#111827] placeholder:text-slate-400"
                />
              </div>

              {/* 2) 일시 카드 + 하루 종일 토글 + 시작~종료 날짜·시간 박스 (첨부 이미지 2 1:1) */}
              <div className="rounded-[18px] border border-slate-200 p-4 space-y-3.5 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-[16px] font-extrabold text-[#111827]">
                    <Calendar className="w-5 h-5 text-[#111827]" />
                    <span>일시</span>
                  </div>
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <span className="text-[15px] font-bold text-[#111827]">하루 종일</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAllDay}
                      onClick={() => setIsAllDay((v) => !v)}
                      className={`relative w-[48px] h-[27px] rounded-full transition-colors cursor-pointer ${
                        isAllDay ? 'bg-[#0E712F]' : 'bg-[#B0B7BF]'
                      }`}
                    >
                      <span
                        className={`block w-[21px] h-[21px] rounded-full bg-white shadow-sm transition-transform ${
                          isAllDay ? 'translate-x-[24px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </button>
                  </label>
                </div>

                {/* 시작 ~ 종료 박스 (클릭 시 인라인 날짜/시간 피커 열림) */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  {/* 시작 일시 카드 */}
                  <div
                    className={`rounded-[14px] border bg-[#FAFBF9] px-1.5 py-2 text-center space-y-1 transition ${
                      activePicker === 'start_date' || activePicker === 'start_time'
                        ? 'border-[#0E712F] ring-2 ring-emerald-100 bg-[#F3FAF5]'
                        : 'border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openDatePicker('start_date')}
                      className={`w-full py-1 px-1 rounded-lg text-[13.5px] font-bold tracking-[-0.02em] cursor-pointer transition ${
                        activePicker === 'start_date'
                          ? 'bg-[#0E712F] text-white'
                          : 'text-[#111827] hover:bg-emerald-50'
                      }`}
                    >
                      {formatDotDateWithWeekday(startDate)}
                    </button>
                    {!isAllDay && (
                      <button
                        type="button"
                        onClick={() => openTimePicker('start_time')}
                        className={`w-full py-1 px-1 rounded-lg text-[14.5px] font-extrabold cursor-pointer transition ${
                          activePicker === 'start_time'
                            ? 'bg-[#0E712F] text-white'
                            : 'text-[#111827] hover:bg-emerald-50'
                        }`}
                      >
                        {formatKoreanAmPmTime(startTime)}
                      </button>
                    )}
                  </div>

                  <span className="text-[16px] font-bold text-slate-600">~</span>

                  {/* 종료 일시 카드 */}
                  <div
                    className={`rounded-[14px] border bg-[#FAFBF9] px-1.5 py-2 text-center space-y-1 transition ${
                      activePicker === 'end_date' || activePicker === 'end_time'
                        ? 'border-[#0E712F] ring-2 ring-emerald-100 bg-[#F3FAF5]'
                        : 'border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openDatePicker('end_date')}
                      className={`w-full py-1 px-1 rounded-lg text-[13.5px] font-bold tracking-[-0.02em] cursor-pointer transition ${
                        activePicker === 'end_date'
                          ? 'bg-[#0E712F] text-white'
                          : 'text-[#111827] hover:bg-emerald-50'
                      }`}
                    >
                      {formatDotDateWithWeekday(endDate || startDate)}
                    </button>
                    {!isAllDay && (
                      <button
                        type="button"
                        onClick={() => openTimePicker('end_time')}
                        className={`w-full py-1 px-1 rounded-lg text-[14.5px] font-extrabold cursor-pointer transition ${
                          activePicker === 'end_time'
                            ? 'bg-[#0E712F] text-white'
                            : 'text-[#111827] hover:bg-emerald-50'
                        }`}
                      >
                        {formatKoreanAmPmTime(endTime)}
                      </button>
                    )}
                  </div>
                </div>

                {/* 인라인 날짜 피커 패널 */}
                {(activePicker === 'start_date' || activePicker === 'end_date') && (
                  <div className="rounded-[16px] border border-emerald-200 bg-[#F9FCFA] p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-extrabold text-[#0E712F]">
                        {activePicker === 'start_date' ? '시작 날짜 선택' : '종료 날짜 선택'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const dt = new Date(Date.UTC(pickerYear, pickerMonth - 2, 1));
                            setPickerYear(dt.getUTCFullYear());
                            setPickerMonth(dt.getUTCMonth() + 1);
                          }}
                          className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4 text-slate-700" />
                        </button>
                        <span className="text-[14px] font-black text-[#111827] min-w-[88px] text-center">
                          {pickerYear}년 {pickerMonth}월
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const dt = new Date(Date.UTC(pickerYear, pickerMonth, 1));
                            setPickerYear(dt.getUTCFullYear());
                            setPickerMonth(dt.getUTCMonth() + 1);
                          }}
                          className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4 text-slate-700" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 text-center text-[11.5px] font-extrabold text-slate-500">
                      {['일', '월', '화', '수', '목', '금', '토'].map((w, i) => (
                        <div
                          key={w}
                          className={
                            i === 0 ? 'text-rose-500' : i === 6 ? 'text-blue-600' : 'text-slate-600'
                          }
                        >
                          {w}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {pickerMonthCells.map((cell) => {
                        if (!cell.inCurrentMonth) {
                          return <div key={cell.ymd} className="h-8" />;
                        }
                        const currentVal = activePicker === 'start_date' ? startDate : endDate || startDate;
                        const isPicked = cell.ymd === currentVal;
                        const isDisabled = activePicker === 'end_date' && cell.ymd < startDate;
                        return (
                          <button
                            key={cell.ymd}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => {
                              if (activePicker === 'start_date') {
                                setStartDate(cell.ymd);
                                if (!endDate || endDate < cell.ymd) setEndDate(cell.ymd);
                              } else {
                                setEndDate(cell.ymd);
                              }
                              setActivePicker(null);
                            }}
                            className={`h-8 rounded-lg text-[13px] font-bold transition ${
                              isDisabled
                                ? 'text-slate-300 cursor-not-allowed'
                                : isPicked
                                  ? 'bg-[#0E712F] text-white font-black cursor-pointer'
                                  : 'hover:bg-emerald-100 text-slate-800 cursor-pointer'
                            }`}
                          >
                            {cell.dayNum}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-emerald-100">
                      <input
                        type="date"
                        value={activePicker === 'start_date' ? startDate : endDate || startDate}
                        min={activePicker === 'end_date' ? startDate : undefined}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (!v) return;
                          if (activePicker === 'start_date') {
                            setStartDate(v);
                            if (!endDate || endDate < v) setEndDate(v);
                          } else {
                            setEndDate(v);
                          }
                        }}
                        className="h-8 px-2 rounded-lg border border-slate-300 bg-white text-[12.5px] font-bold text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setActivePicker(null)}
                        className="px-3 py-1 rounded-full bg-[#0E712F] text-white text-[12px] font-extrabold cursor-pointer"
                      >
                        닫기
                      </button>
                    </div>
                  </div>
                )}

                {/* 인라인 시간 피커 패널 (오전/오후 + 시 + 분 원탭 선택) */}
                {!isAllDay &&
                  (activePicker === 'start_time' || activePicker === 'end_time') &&
                  (() => {
                    const isStart = activePicker === 'start_time';
                    const curVal = isStart ? startTime : endTime;
                    const { isPm, h12, min } = parseHhMm(curVal);
                    const applyTime = (nextIsPm: boolean, nextH12: number, nextMin: number) => {
                      const nextStr = composeHhMm(nextIsPm, nextH12, nextMin);
                      if (isStart) {
                        setStartTime(nextStr);
                        if ((endDate || startDate) === startDate && endTime <= nextStr) {
                          setEndTime(addOneHourHhMm(nextStr));
                        }
                      } else {
                        setEndTime(nextStr);
                      }
                    };
                    return (
                      <div className="rounded-[16px] border border-emerald-200 bg-[#F9FCFA] p-3 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-extrabold text-[#0E712F]">
                            {isStart ? '시작 시간 선택' : '종료 시간 선택'} ({formatKoreanAmPmTime(curVal)})
                          </span>
                          <div className="inline-flex rounded-full bg-white border border-slate-200 p-0.5">
                            <button
                              type="button"
                              onClick={() => applyTime(false, h12, min)}
                              className={`px-3 py-1 rounded-full text-[12.5px] font-extrabold cursor-pointer transition ${
                                !isPm ? 'bg-[#0E712F] text-white' : 'text-slate-600'
                              }`}
                            >
                              오전
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTime(true, h12, min)}
                              className={`px-3 py-1 rounded-full text-[12.5px] font-extrabold cursor-pointer transition ${
                                isPm ? 'bg-[#0E712F] text-white' : 'text-slate-600'
                              }`}
                            >
                              오후
                            </button>
                          </div>
                        </div>

                        {/* 시 선택 (1~12) */}
                        <div className="space-y-1">
                          <div className="text-[11.5px] font-bold text-slate-500">시</div>
                          <div className="grid grid-cols-6 gap-1.5">
                            {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((hr) => (
                              <button
                                key={hr}
                                type="button"
                                onClick={() => applyTime(isPm, hr, min)}
                                className={`h-8 rounded-lg text-[13px] font-extrabold cursor-pointer transition ${
                                  h12 === hr
                                    ? 'bg-[#0E712F] text-white'
                                    : 'bg-white border border-slate-200 text-slate-800 hover:bg-emerald-50'
                                }`}
                              >
                                {hr}시
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 분 선택 (00~50) */}
                        <div className="space-y-1">
                          <div className="text-[11.5px] font-bold text-slate-500">분</div>
                          <div className="grid grid-cols-6 gap-1.5">
                            {[0, 10, 20, 30, 40, 50].map((mn) => (
                              <button
                                key={mn}
                                type="button"
                                onClick={() => applyTime(isPm, h12, mn)}
                                className={`h-8 rounded-lg text-[13px] font-extrabold cursor-pointer transition ${
                                  min === mn
                                    ? 'bg-[#0E712F] text-white'
                                    : 'bg-white border border-slate-200 text-slate-800 hover:bg-emerald-50'
                                }`}
                              >
                                {String(mn).padStart(2, '0')}분
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-emerald-100">
                          <input
                            type="time"
                            value={curVal}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (!v) return;
                              if (isStart) {
                                setStartTime(v);
                                if ((endDate || startDate) === startDate && endTime <= v) {
                                  setEndTime(addOneHourHhMm(v));
                                }
                              } else {
                                setEndTime(v);
                              }
                            }}
                            className="h-8 px-2 rounded-lg border border-slate-300 bg-white text-[12.5px] font-bold text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setActivePicker(null)}
                            className="px-3.5 py-1 rounded-full bg-[#0E712F] text-white text-[12.5px] font-extrabold cursor-pointer"
                          >
                            선택 완료
                          </button>
                        </div>
                      </div>
                    );
                  })()}
              </div>

              {/* 3) 장소 (선택) */}
              <div className="rounded-[16px] border border-slate-200 px-4 h-[52px] flex items-center gap-3 focus-within:border-[#0E712F] focus-within:ring-2 focus-within:ring-emerald-100 bg-white">
                <MapPin className="w-5 h-5 text-[#111827] shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="장소 (선택)"
                  className="w-full h-full outline-none text-[15.5px] font-semibold text-[#111827] placeholder:text-slate-400 bg-transparent"
                />
              </div>

              {/* 4) 메모 (선택) */}
              <div className="rounded-[16px] border border-slate-200 p-4 flex items-start gap-3 focus-within:border-[#0E712F] focus-within:ring-2 focus-within:ring-emerald-100 bg-white">
                <FileText className="w-5 h-5 text-[#111827] shrink-0 mt-0.5" />
                <textarea
                  rows={4}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="메모 (선택)"
                  className="w-full outline-none text-[15.5px] font-medium text-[#111827] placeholder:text-slate-400 resize-none bg-transparent leading-relaxed"
                />
              </div>

              {/* 5) 색상 (6색 원형 팔레트 피커 — 첨부 이미지 2 1:1) */}
              <div className="rounded-[16px] border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-2.5 text-[15.5px] font-extrabold text-[#111827] shrink-0">
                  <Palette className="w-5 h-5 text-[#111827]" />
                  <span>색상</span>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  {CALENDAR_PICKER_COLORS.map((c) => {
                    const isPicked = selectedColorHex.toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={`색상 ${c.label}`}
                        onClick={() => setSelectedColorHex(c.hex)}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-2xs"
                        style={{
                          backgroundColor: c.hex,
                          boxShadow: isPicked ? `0 0 0 2px #fff, 0 0 0 4px ${c.hex}` : undefined,
                        }}
                      >
                        {isPicked && <Check className="w-4 h-4 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6) 관련 작물 연결 & 사진 첨부 (미니멀 보조 옵션) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-[14px] border border-slate-200 px-3.5 h-[46px] flex items-center gap-2 bg-[#FAFBF9]">
                  <Sprout className="w-4 h-4 text-[#0E712F] shrink-0" />
                  <select
                    value={relatedRequestNo}
                    onChange={(e) => setRelatedRequestNo(e.target.value)}
                    className="w-full h-full bg-transparent outline-none text-[13.5px] font-bold text-slate-700"
                  >
                    <option value="">관련 작물 (선택 · 기타)</option>
                    {cropOptions.map((cp) => (
                      <option key={cp.request_no} value={cp.request_no}>
                        {cp.cropName}
                        {cp.cultivarName ? ` (${cp.cultivarName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {photoUrl ? (
                  <div className="rounded-[14px] border border-emerald-200 bg-emerald-50/70 px-3.5 h-[46px] flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-emerald-900 truncate">
                      사진 첨부됨 ({photoName || '이미지'})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl('');
                        setPhotoName('');
                      }}
                      className="text-[12px] font-extrabold text-rose-600 cursor-pointer shrink-0"
                    >
                      삭제
                    </button>
                  </div>
                ) : (
                  <label className="relative rounded-[14px] border border-slate-200 bg-[#FAFBF9] hover:bg-emerald-50/50 px-3.5 h-[46px] flex items-center justify-center gap-2 text-[13.5px] font-bold text-slate-700 cursor-pointer transition">
                    <Camera className="w-4 h-4 text-[#0E712F]" />
                    <span>사진 첨부 (선택)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoChange(e.target.files?.[0])}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    />
                  </label>
                )}
              </div>
            </form>
          )}
        </div>

        {/* 하단 버튼 바 (첨부 이미지 2: 좌측 흰 캡슐 '취소' | 우측 짙은 그린 캡슐 '저장') */}
        <div
          className="px-4 py-4 border-t border-slate-100 bg-white shrink-0"
          style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))' }}
        >
          {mode === 'detail' ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-[52px] rounded-full border-[1.8px] border-[#0E712F] bg-white hover:bg-[#F3FAF5] text-[#0E712F] font-extrabold text-[17px] cursor-pointer transition"
              >
                목록으로
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleToggleDoneQuick}
                className={`h-[52px] rounded-full font-extrabold text-[17px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  status === 'DONE'
                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                    : 'bg-[#0E712F] hover:bg-[#0B5D26] text-white shadow-[0_4px_12px_rgba(14,113,47,0.25)]'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>{status === 'DONE' ? '예정으로 변경' : '완료 처리'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-[52px] rounded-full border-[1.8px] border-[#0E712F] bg-white hover:bg-[#F3FAF5] text-[#0E712F] font-extrabold text-[17px] cursor-pointer transition"
              >
                취소
              </button>
              <button
                type="submit"
                form="farm-journal-event-form"
                disabled={isSubmitting}
                className="h-[52px] rounded-full bg-[#0E712F] hover:bg-[#0B5D26] active:scale-[0.99] text-white font-extrabold text-[17px] shadow-[0_4px_12px_rgba(14,113,47,0.25)] cursor-pointer transition disabled:opacity-60"
              >
                {isSubmitting ? '저장 중...' : '저장'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
