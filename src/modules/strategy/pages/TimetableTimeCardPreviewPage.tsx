import { useState } from 'react'
import { TimetableTimeCard, type TimetableCardData } from '../components/TimetableTimeCard'
import type { TimetableSnapshot } from '../types'

const data: TimetableCardData = {
  semesters: [{ id: 'semester-demo', name: '2026 秋季', startDate: '2026-09-01', endDate: '2027-01-15' }],
  laboratories: [{ id: 'lab-demo', laboratoryName: '电子实验室' }],
  loadCourses: async () => [{ id: 'course-demo', semesterId: 'semester-demo',
    semester: { id: 'semester-demo', name: '2026 秋季', startDate: '2026-09-01', endDate: '2027-01-15', createAt: '', updateAt: '' },
    laboratoryId: 'lab-demo', laboratoryName: '电子实验室', courseName: '电路实验', teacherName: '陈老师',
    weekType: 'Single', startWeek: 1, endWeek: 16, weekday: 3,
    startSection: 1, endSection: 2, startTime: '08:00:00', endTime: '09:40:00' }],
}

export default function TimetableTimeCardPreviewPage() {
  const [value, setValue] = useState<TimetableSnapshot | null>(null)
  return <main className="grid gap-4 p-6">
    <h1 className="text-xl font-bold">课表时间条件卡预览</h1>
    <p>本地固定数据，可导入、修改、新增、删除并检查重新导入覆盖确认。</p>
    <TimetableTimeCard value={value} onChange={setValue} previewData={data} />
    <output aria-label="课程规则输出"><pre className="overflow-auto rounded-xl bg-slate-100 p-4">{JSON.stringify(value, null, 2)}</pre></output>
  </main>
}
