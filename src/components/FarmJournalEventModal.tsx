import React, { useEffect, useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  Bell,
  Camera,
  Check,
  Trash2,
  Edit3,
  AlertCircle,
  Sprout,
  Tag,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import {
  ALARM_OPTION_LABELS,
  CROP_WORK_QUICK_TAGS,
  CustomFarmJournalEventRecord,
  FarmJournalCropOption,
  FarmJournalEventCategory,
  FarmJournalUnifiedEvent,
  GENERAL_QUICK_TAGS,
  formatKoreanMonthDay,
  formatShortMdRange,
  resolveCropColorTheme,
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
  const [eventCategory, setEventCategory] = useState<FarmJournalEventCategory>('GENERAL');
  const [relatedRequestNo, setRelatedRequestNo] = useState('');
  const [startDate, setStartDate] = useState(defaultDateYmd);
  const [endDate, setEndDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [alarmOption, setAlarmOption] = useState('NONE');
  const [status, setStatus] = useState<'PLANNED' | 'DONE'>('PLANNED');
  const [memo, setMemo] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('');

  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setIsConfirmingDelete(false);

    if (mode === 'create') {
      setTitle('');
      setEventCategory('GENERAL');
      setRelatedRequestNo('');
      setStartDate(defaultDateYmd);
      setEndDate('');
      setEventTime('');
      setAlarmOption('NONE');
      setStatus('PLANNED');
      setMemo('');
      setPhotoUrl('');
      setPhotoName('');
      return;
    }

    const rec = initialEvent?.customRecord;
    if (rec) {
      setTitle(rec.title || initialEvent?.title || '');
      setEventCategory(rec.event_category === 'CROP_WORK' ? 'CROP_WORK' : 'GENERAL');
      setRelatedRequestNo(rec.related_request_no || '');
      setStartDate(rec.start_date || defaultDateYmd);
      setEndDate(rec.end_date || '');
      setEventTime(rec.event_time || '');
      setAlarmOption(rec.alarm_option || 'NONE');
      setStatus(rec.status === 'DONE' ? 'DONE' : 'PLANNED');
      setMemo(rec.memo || '');
      setPhotoUrl(rec.photo_url || '');
      setPhotoName(rec.photo_name || '');

      // 사진이 있거나 상세 조회가 필요하면 단건 API로 지연 로드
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
      setErrorMsg('일정명을 입력해 주세요.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setErrorMsg('시작일을 올바르게 선택해 주세요.');
      return;
    }
    if (endDate && endDate < startDate) {
      setErrorMsg('종료일은 시작일보다 빠를 수 없습니다.');
      return;
    }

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

    const payload = {
      email,
      title: trimmedTitle,
      event_category: eventCategory,
      related_request_no: relatedRequestNo,
      related_crop_name_snapshot: cropSnapshot,
      related_farmland_snapshot: farmlandSnapshot,
      start_date: startDate,
      end_date: endDate,
      event_time: eventTime,
      alarm_option: alarmOption,
      status,
      memo: memo.trim(),
      photo_url: photoUrl,
      photo_name: photoName,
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

  const quickTags = eventCategory === 'CROP_WORK' ? CROP_WORK_QUICK_TAGS : GENERAL_QUICK_TAGS;
  const detailTheme = resolveCropColorTheme(
    initialEvent?.cropLabel || initialEvent?.customRecord?.related_crop_name_snapshot || '기타'
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[540px] max-h-[92dvh] bg-white rounded-t-[26px] sm:rounded-[24px] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* 상단 헤더 */}
        <div className="px-5 py-4 border-b border-slate-200 bg-[#F4FAF6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-6 rounded-full bg-[#0E712F] shrink-0" />
            <h2 className="text-[19px] font-black text-[#111827] tracking-[-0.03em] truncate">
              {mode === 'create'
                ? '영농일정 추가'
                : mode === 'edit'
                  ? '영농일정 수정'
                  : '영농일정 상세'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[13.5px] font-bold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'detail' && initialEvent ? (
            <div className="space-y-4">
              {/* 상단 배지 + 타이틀 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12.5px] font-extrabold"
                      style={{ backgroundColor: detailTheme.softBg, color: detailTheme.hex }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: detailTheme.hex }}
                      />
                      {initialEvent.cropLabel}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[12px] font-bold">
                      {eventCategory === 'CROP_WORK' ? '수시 재배작업' : '기타 영농일정'}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[12.5px] font-extrabold ${
                      status === 'DONE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : initialEvent.status === 'OVERDUE'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {status === 'DONE'
                      ? '✓ 완료됨'
                      : initialEvent.status === 'OVERDUE'
                        ? '지연 (미완료)'
                        : '예정'}
                  </span>
                </div>

                <h3 className="text-[20px] font-black text-[#111827] leading-snug break-keep">
                  {title}
                </h3>

                {initialEvent.subLocationLabel && (
                  <div className="text-[13.5px] font-semibold text-slate-600 flex items-center gap-1.5">
                    <Sprout className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{initialEvent.subLocationLabel}</span>
                  </div>
                )}
              </div>

              {/* 일시 / 알림 요약 */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-[14px]">
                <div className="flex items-center gap-2.5 text-slate-800 font-bold">
                  <Calendar className="w-4 h-4 text-[#0E712F] shrink-0" />
                  <span>
                    {formatKoreanMonthDay(startDate)}
                    {endDate && endDate > startDate
                      ? ` ~ ${formatKoreanMonthDay(endDate)} (${formatShortMdRange(startDate, endDate)})`
                      : ''}
                  </span>
                </div>
                {eventTime && (
                  <div className="flex items-center gap-2.5 text-slate-700 font-semibold">
                    <Clock className="w-4 h-4 text-[#0E712F] shrink-0" />
                    <span>{eventTime}</span>
                  </div>
                )}
                {alarmOption && alarmOption !== 'NONE' && (
                  <div className="flex items-center gap-2.5 text-slate-700 font-semibold">
                    <Bell className="w-4 h-4 text-[#0E712F] shrink-0" />
                    <span>{ALARM_OPTION_LABELS[alarmOption] || alarmOption}</span>
                  </div>
                )}
              </div>

              {/* 메모 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                <div className="text-[13px] font-extrabold text-slate-500">메모</div>
                <p className="text-[14.5px] font-medium text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {memo || '작성된 메모가 없습니다.'}
                </p>
              </div>

              {/* 사진 (지연 로드) */}
              {(photoUrl || isLoadingDetail) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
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
                      className="w-full max-h-[300px] object-contain rounded-xl bg-slate-50 border border-slate-200"
                    />
                  )}
                </div>
              )}

              {/* 관련 작물 바로가기 */}
              {relatedRequestNo &&
                cropOptions.some((c) => c.request_no === relatedRequestNo) &&
                onOpenRelatedCrop && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRelatedCrop(relatedRequestNo);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[13.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Sprout className="w-4 h-4" />
                    <span>연결된 작물 재배관리 바로가기 →</span>
                  </button>
                )}

              {/* 삭제 확인 영역 */}
              {isConfirmingDelete && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-3">
                  <div className="text-[14px] font-extrabold text-rose-800">
                    이 영농일정을 정말 삭제하시겠습니까?
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsConfirmingDelete(false)}
                      className="py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-[13.5px] font-bold cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleDeleteConfirm}
                      className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[13.5px] font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {isSubmitting ? '삭제 중...' : '삭제 확인'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="farm-journal-event-form" onSubmit={handleSubmit} className="space-y-4">
              {/* 1) 일정 구분 (기타 영농일정 vs 수시 재배작업) */}
              <div className="space-y-2">
                <label className="block text-[13.5px] font-extrabold text-slate-800">
                  일정 구분 <span className="text-rose-600">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEventCategory('GENERAL')}
                    className={`py-2.5 px-3 rounded-xl border text-[14px] font-extrabold transition cursor-pointer ${
                      eventCategory === 'GENERAL'
                        ? 'bg-[#0E712F] text-white border-[#0E712F] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    기타 영농일정
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventCategory('CROP_WORK')}
                    className={`py-2.5 px-3 rounded-xl border text-[14px] font-extrabold transition cursor-pointer ${
                      eventCategory === 'CROP_WORK'
                        ? 'bg-[#0E712F] text-white border-[#0E712F] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    수시 재배작업
                  </button>
                </div>
                {eventCategory === 'CROP_WORK' && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[12.5px] font-semibold text-amber-900 leading-relaxed">
                    정기 생육단계 작업(시비·방제·수확 등)은 캘린더의 기존 일정을 눌러 기록해 주세요.
                    이곳에 등록한 수시 작업은 선택한 작물의 작업일지에도 자동 연동됩니다.
                  </div>
                )}
              </div>

              {/* 2) 원탭 추천 태그 + 일정명 */}
              <div className="space-y-2">
                <label className="block text-[13.5px] font-extrabold text-slate-800">
                  일정명 <span className="text-rose-600">*</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {quickTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTitle(tag)}
                      className={`px-2.5 py-1 rounded-full text-[12.5px] font-bold border transition cursor-pointer inline-flex items-center gap-1 ${
                        title === tag
                          ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                          : 'bg-[#F3F6F4] border-slate-200 text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      <Tag className="w-3 h-3" />
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    eventCategory === 'CROP_WORK'
                      ? '예: 태풍 대비 지주 보강, 배수로 정비'
                      : '예: 농기계 수리, 농자재 구입, 출하'
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-[#0E712F] focus:ring-2 focus:ring-emerald-100 outline-none text-[15px] font-semibold text-slate-900"
                />
              </div>

              {/* 3) 관련 작물 */}
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-extrabold text-slate-800">
                  관련 작물 {eventCategory === 'CROP_WORK' ? '(선택 권장)' : '(선택)'}
                </label>
                <select
                  value={relatedRequestNo}
                  onChange={(e) => setRelatedRequestNo(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-[#0E712F] outline-none bg-white text-[14.5px] font-semibold text-slate-900"
                >
                  <option value="">해당 없음 (농장 공통 / 기타)</option>
                  {cropOptions.map((cp) => (
                    <option key={cp.request_no} value={cp.request_no}>
                      {cp.cropName}
                      {cp.cultivarName ? ` (${cp.cultivarName})` : ''}
                      {cp.farmlandTitle ? ` · ${cp.farmlandTitle}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4) 시작일 / 종료일 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[13.5px] font-extrabold text-slate-800">
                    시작일 <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 focus:border-[#0E712F] outline-none text-[14px] font-bold text-slate-900 bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[13.5px] font-extrabold text-slate-800">
                    종료일 <span className="text-slate-400 font-semibold">(선택)</span>
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 focus:border-[#0E712F] outline-none text-[14px] font-bold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* 5) 시간 / 진행 상태 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[13.5px] font-extrabold text-slate-800">
                    시간 <span className="text-slate-400 font-semibold">(선택)</span>
                  </label>
                  <input
                    type="time"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 focus:border-[#0E712F] outline-none text-[14px] font-bold text-slate-900 bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[13.5px] font-extrabold text-slate-800">
                    진행 상태
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 h-11">
                    <button
                      type="button"
                      onClick={() => setStatus('PLANNED')}
                      className={`rounded-xl border text-[13.5px] font-extrabold cursor-pointer transition ${
                        status === 'PLANNED'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      예정
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('DONE')}
                      className={`rounded-xl border text-[13.5px] font-extrabold cursor-pointer transition ${
                        status === 'DONE'
                          ? 'bg-[#0E712F] text-white border-[#0E712F]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      완료
                    </button>
                  </div>
                </div>
              </div>

              {/* 6) 앱 내 알림 설정 */}
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-extrabold text-slate-800">
                  앱 내 알림 브리핑 <span className="text-slate-400 font-semibold">(선택)</span>
                </label>
                <select
                  value={alarmOption}
                  onChange={(e) => setAlarmOption(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-[#0E712F] outline-none bg-white text-[14px] font-semibold text-slate-900"
                >
                  {Object.entries(ALARM_OPTION_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <p className="text-[11.5px] font-medium text-slate-500">
                  * 설정한 일정은 영농일지 접속 시 상단 브리핑 알림으로 안내됩니다.
                </p>
              </div>

              {/* 7) 메모 */}
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-extrabold text-slate-800">메모</label>
                <textarea
                  rows={3}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="작업 내용, 구매 내역, 수리 업체, 특이사항 등을 자유롭게 기록하세요."
                  className="w-full p-3.5 rounded-xl border border-slate-300 focus:border-[#0E712F] focus:ring-2 focus:ring-emerald-100 outline-none text-[14.5px] font-medium text-slate-900 resize-none"
                />
              </div>

              {/* 8) 사진 첨부 */}
              <div className="space-y-2">
                <label className="block text-[13.5px] font-extrabold text-slate-800">
                  사진 첨부 <span className="text-slate-400 font-semibold">(선택)</span>
                </label>
                {photoUrl ? (
                  <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                    <img
                      src={photoUrl}
                      alt={photoName || '첨부 사진'}
                      className="w-full max-h-[200px] object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl('');
                        setPhotoName('');
                      }}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[12px] font-bold cursor-pointer"
                    >
                      사진 삭제
                    </button>
                  </div>
                ) : (
                  <label className="relative flex items-center justify-center gap-2 h-12 rounded-xl border border-dashed border-[#86B898] bg-[#F5FBF7] hover:bg-[#EAF6EE] text-[#0E712F] text-[14px] font-extrabold cursor-pointer transition">
                    <Camera className="w-4 h-4" />
                    <span>사진 촬영 또는 앨범에서 선택</span>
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

        {/* 하단 버튼 바 */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-white shrink-0">
          {mode === 'detail' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleToggleDoneQuick}
                className={`flex-1 h-12 rounded-xl font-extrabold text-[14.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  status === 'DONE'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                    : 'bg-[#0E712F] hover:bg-[#0B5D26] text-white shadow-xs'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{status === 'DONE' ? '예정으로 되돌리기' : '완료 처리'}</span>
              </button>
              <button
                type="button"
                onClick={onSwitchToEdit}
                className="h-12 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-extrabold text-[14px] inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Edit3 className="w-4 h-4" />
                <span>수정</span>
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingDelete((v) => !v)}
                aria-label="삭제"
                className="h-12 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold text-[14px] inline-flex items-center justify-center cursor-pointer transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-[15px] cursor-pointer transition"
              >
                취소
              </button>
              <button
                type="submit"
                form="farm-journal-event-form"
                disabled={isSubmitting}
                className="col-span-2 h-12 rounded-xl bg-[#0E712F] hover:bg-[#0B5D26] active:scale-[0.99] text-white font-extrabold text-[15.5px] inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition disabled:opacity-60"
              >
                <Check className="w-5 h-5 stroke-[2.6]" />
                <span>{isSubmitting ? '저장 중...' : mode === 'edit' ? '수정 저장' : '일정 저장'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
