import { useEffect, useRef, useState } from 'react'
import './TimetableTimeCard.css'
import { listSemesters, listTimetables } from '@/modules/edu/api/edu'
import { getLaboratories } from '@/modules/laboratory/api/laboratories'
import type { Semester, Timetable } from '@/modules/edu/types'
import type { CourseTimeRule, TimetableSnapshot } from '../types'
import { createDraftId } from '../store/strategyDraftStore'

export interface TimetableCardData {
  semesters: Pick<Semester, 'id' | 'name' | 'startDate' | 'endDate'>[]
  laboratories: { id: string; laboratoryName: string }[]
  loadCourses: (semesterId: string, laboratoryId: string) => Promise<Timetable[]>
}

export function TimetableTimeCard({ value, onChange, previewData }: {
  value?: TimetableSnapshot | null
  onChange: (value: TimetableSnapshot) => void
  previewData?: TimetableCardData
}) {
  const [data, setData] = useState<TimetableCardData | null>(previewData ?? null)
  const [laboratoryId, setLaboratoryId] = useState(value?.laboratoryId ?? '')
  const [semesterId, setSemesterId] = useState(value?.semesterId ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [search, setSearch] = useState('')
  const sheet = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (previewData) return
    let active = true
    Promise.all([listSemesters(), getLaboratories([], [])]).then(([semesters, laboratories]) => {
      if (active) setData({ semesters, laboratories, loadCourses: (semester, laboratory) => listTimetables(semester, [laboratory]) })
    }).catch(() => { if (active) setError('加载实验室或学期失败，请重新打开课表卡重试') })
    return () => { active = false }
  }, [previewData])
  const load = async () => {
    const semester = data?.semesters.find((item) => item.id === semesterId)
    if (!semester || !laboratoryId || !data) return
    setBusy(true)
    setError('')
    setConfirming(false)
    try {
      const courses = await data.loadCourses(semesterId, laboratoryId)
      if (!courses.length) { setError('所选实验室和学期没有课程，原内容已保留；空课表不能保存'); return }
      onChange({ laboratoryId, semesterId, semesterStartDate: semester.startDate,
        matchMode: value?.matchMode ?? 'CLASS_TIME',
        semesterEndDate: semester.endDate, zoneId: value?.zoneId ?? 'Asia/Shanghai',
        rules: courses.map((course) => ({ ruleId: createDraftId('course'), sourceTimetableId: course.id,
          courseName: course.courseName, teacherName: course.teacherName, startSection: course.startSection, endSection: course.endSection, startWeek: course.startWeek,
          endWeek: course.endWeek, weekType: course.weekType, weekday: course.weekday,
          startTime: course.startTime, endTime: course.endTime })) })
    } catch (cause: unknown) {
      const reason = cause instanceof Error ? cause.message : '未知错误'
      setError(`导入失败：${reason}。原内容已保留，请重试`)
    } finally { setBusy(false) }
  }
  const updateRule = (index: number, patch: Partial<CourseTimeRule>) => {
    if (value) onChange({ ...value, rules: value.rules.map((rule, i) => i === index ? { ...rule, ...patch } : rule) })
  }
  const inputClass = 'min-w-0 rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:ring-2 focus:ring-orange-300 disabled:opacity-50 active:scale-[.98]'
  return <div className="grid gap-3 overflow-hidden rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
    <h3 className="font-semibold tracking-tight text-orange-950">关联课表</h3>
    <p className="text-sm text-slate-500">导入独立副本；修改仅影响当前时间条件组。</p>
    {value && <label className="grid gap-1 text-xs font-semibold text-orange-950">满足条件
      <select aria-label="课表满足模式" className={inputClass} disabled={busy} value={value.matchMode ?? 'CLASS_TIME'}
        onChange={(event) => onChange({ ...value, matchMode: event.target.value as 'CLASS_TIME' | 'FREE_TIME' })}>
        <option value="CLASS_TIME">有课时满足</option><option value="FREE_TIME">无课时满足（全天）</option>
      </select>
      <span className="font-normal text-orange-900/70">{value.matchMode === 'FREE_TIME' ? '在所选学期内，合并课程时间后取全天补集；无课日期整天满足，学期外不满足。' : '任一课程时间段内满足。'}</span>
    </label>}
    <div className="flex flex-wrap gap-2">
      <select aria-label="课表实验室" disabled={busy} className={inputClass} value={laboratoryId} onChange={(e) => setLaboratoryId(e.target.value)}>
        <option value="">选择实验室</option>{data?.laboratories.map((item) => <option key={item.id} value={item.id}>{item.laboratoryName}</option>)}
      </select>
      <select aria-label="课表学期" disabled={busy} className={inputClass} value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
        <option value="">选择学期</option>{data?.semesters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <button type="button" disabled={busy || !laboratoryId || !semesterId || !data} className={inputClass}
        onClick={() => value ? setConfirming(true) : void load()}>{busy ? '导入中…' : value ? '重新导入' : '导入课表'}</button>
    </div>
    {confirming && <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"><div role="alertdialog" aria-modal="true" aria-label="确认覆盖课程规则" className="max-w-lg rounded-xl border border-amber-400 bg-amber-50 p-6">
      <p>重新导入将覆盖当前全部课程规则，包括手动新增、修改和删除。是否继续？</p>
      <button type="button" className={inputClass} onClick={() => void load()}>确认覆盖</button>{' '}
      <button type="button" className={inputClass} onClick={() => setConfirming(false)}>取消</button>
    </div></div>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {!value?.rules.length && <p className="text-sm text-amber-700">暂无课程规则，不能保存。</p>}
    <footer className="-mx-4 -mb-4 mt-1 flex items-center justify-between gap-4 border-t border-orange-200/70 bg-orange-100/60 px-4 py-3">
      <div className="min-w-0"><p className="text-sm font-semibold text-orange-950">{value ? `已导入 ${value.rules.length} 条课程规则` : '尚未导入课表'}</p>
        {value && <p className="mt-1 truncate text-xs text-orange-900/70">{data?.laboratories.find((item) => item.id === value.laboratoryId)?.laboratoryName ?? value.laboratoryId} · {data?.semesters.find((item) => item.id === value.semesterId)?.name ?? value.semesterId}</p>}
      </div>
      <button type="button" disabled={!value} className={`${inputClass} shrink-0 font-semibold`} onClick={() => { setSearch(''); sheet.current?.showModal() }}>明细 <span aria-hidden="true">↗</span></button>
    </footer>
    <dialog ref={sheet} aria-label="课程规则明细" className="timetable-rule-sheet">
      <div className="sticky top-0 z-10 border-b border-orange-100 bg-white/95 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold tracking-wider text-orange-700">关联课表</p><h3 className="mt-1 text-xl font-semibold tracking-tight text-stone-900">课程规则明细 <span className="text-sm text-orange-700">{value?.rules.length ?? 0} 条</span></h3></div>
          <button type="button" autoFocus className={inputClass} onClick={() => sheet.current?.close()}>关闭明细</button></div>
        <input aria-label="按课程名称搜索" type="search" placeholder="搜索课程名称…" value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputClass} mt-4 w-full`} />
        <p className="mt-2 text-xs text-stone-500">修改即时保留在当前条件组，关闭后可继续编辑。</p>
      </div>
      <div className="grid gap-4 p-5">
      {value?.rules.length === 0 && <p className="text-sm text-orange-800">暂无课程规则，请新增后保存。</p>}
      {value && value.rules.length > 0 && !value.rules.some((rule) => rule.courseName.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) && <p role="status" className="py-8 text-center text-sm text-stone-500">没有匹配的课程</p>}
    {value?.rules.map((rule, index) => rule.courseName.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) && <fieldset disabled={busy} key={rule.ruleId} className="timetable-course-card min-w-0 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
      <legend>课程 {index + 1}</legend>
      {rule.startSection != null && rule.endSection != null && <p className="mb-3 break-words text-xs text-slate-500">原课表第 {rule.startSection}–{rule.endSection} 节（判断以实际时间为准）</p>}
      <div className="timetable-course-fields">
      <label className="timetable-course-wide">课程名称<input aria-label="课程名称" className={inputClass} value={rule.courseName} onChange={(e) => updateRule(index, { courseName: e.target.value })} /></label>
      <label className="timetable-course-wide">教师名称<input aria-label="教师名称" className={inputClass} value={rule.teacherName} onChange={(e) => updateRule(index, { teacherName: e.target.value })} /></label>
      <label>起始周<input aria-label="起始周" className={inputClass} type="number" min="1" value={rule.startWeek} onChange={(e) => updateRule(index, { startWeek: Number(e.target.value) })} /></label>
      <label>结束周<input aria-label="结束周" className={inputClass} type="number" min="1" value={rule.endWeek} onChange={(e) => updateRule(index, { endWeek: Number(e.target.value) })} /></label>
      <label>周次类型<select aria-label="单双周" className={inputClass} value={rule.weekType} onChange={(e) => updateRule(index, { weekType: e.target.value as CourseTimeRule['weekType'] })}>
        <option value="Both">每周</option><option value="Single">单周</option><option value="Double">双周</option>
      </select></label>
      <label>星期<select aria-label="课程星期" className={inputClass} value={rule.weekday} onChange={(e) => updateRule(index, { weekday: Number(e.target.value) })}>
        {['一', '二', '三', '四', '五', '六', '日'].map((day, i) => <option key={day} value={i + 1}>周{day}</option>)}
      </select></label>
      <label>开始时间<input aria-label="课程开始时间" type="time" step="1" className={inputClass} value={rule.startTime} onChange={(e) => updateRule(index, { startTime: e.target.value })} /></label>
      <label>结束时间<input aria-label="课程结束时间" type="time" step="1" className={inputClass} value={rule.endTime} onChange={(e) => updateRule(index, { endTime: e.target.value })} /></label>
      </div>
      <div className="mt-4 flex justify-end border-t border-orange-100 pt-3"><button type="button" className={`${inputClass} text-red-700`} onClick={() => onChange({ ...value, rules: value.rules.filter((_, i) => i !== index) })}>删除课程</button></div>
    </fieldset>)}
    {value && <button type="button" disabled={busy} className={inputClass} onClick={() => onChange({ ...value, rules: [...value.rules, {
      ruleId: createDraftId('course'), sourceTimetableId: null, courseName: '新增课程', teacherName: '',
      startWeek: 1, endWeek: 1, weekType: 'Both', weekday: 1, startTime: '08:00:00', endTime: '09:40:00',
    }] })}>＋ 新增课程规则</button>}
      </div>
    </dialog>
  </div>
}
