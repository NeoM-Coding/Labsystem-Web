import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import TimetableTimeCardPreviewPage from '../pages/TimetableTimeCardPreviewPage'

describe('independent timetable rule card', () => {
  afterEach(() => { vi.unstubAllGlobals() })
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  })
  it('imports rules, edits independently, confirms replacement and blocks empty state', async () => {
    // HTTP deployments may expose crypto but omit the secure-context-only randomUUID.
    vi.stubGlobal('crypto', {})
    render(<TimetableTimeCardPreviewPage />)
    fireEvent.change(screen.getByLabelText('课表实验室'), { target: { value: 'lab-demo' } })
    fireEvent.change(screen.getByLabelText('课表学期'), { target: { value: 'semester-demo' } })
    fireEvent.click(screen.getByRole('button', { name: '导入课表' }))
    await screen.findByText('已导入 1 条课程规则')
    fireEvent.change(screen.getByLabelText('课表满足模式'), { target: { value: 'FREE_TIME' } })
    expect(screen.getByLabelText('课程规则输出')).toHaveTextContent('FREE_TIME')
    expect(screen.queryByRole('textbox', { name: '课程名称' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /明细/ }))
    await screen.findByDisplayValue('电路实验')
    fireEvent.change(screen.getByLabelText('按课程名称搜索'), { target: { value: '不存在' } })
    expect(screen.getByText('没有匹配的课程')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('按课程名称搜索'), { target: { value: '电路' } })
    expect(screen.getByLabelText('课程名称')).toHaveValue('电路实验')
    fireEvent.change(screen.getByLabelText('按课程名称搜索'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('课程开始时间'), { target: { value: '09:00:00' } })
    fireEvent.click(screen.getByRole('button', { name: '关闭明细' }))
    fireEvent.click(screen.getByRole('button', { name: '重新导入' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    fireEvent.click(screen.getByRole('button', { name: /明细/ }))
    expect(screen.getByLabelText('课程开始时间')).toHaveValue('09:00:00')
    fireEvent.click(screen.getByRole('button', { name: '关闭明细' }))
    fireEvent.click(screen.getByRole('button', { name: '重新导入' }))
    fireEvent.click(screen.getByRole('button', { name: '确认覆盖' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '重新导入' })).toBeEnabled())
    expect(screen.getByLabelText('课表满足模式')).toHaveValue('FREE_TIME')
    fireEvent.click(screen.getByRole('button', { name: /明细/ }))
    await waitFor(() => expect(screen.getByLabelText('课程开始时间')).toHaveValue('08:00:00'))
    fireEvent.click(screen.getByRole('button', { name: '＋ 新增课程规则' }))
    expect(screen.getAllByLabelText('课程名称')).toHaveLength(2)
    fireEvent.click(screen.getAllByRole('button', { name: '删除课程' })[0])
    fireEvent.click(screen.getByRole('button', { name: '删除课程' }))
    expect(screen.getByText('暂无课程规则，不能保存。')).toBeInTheDocument()
  })
})
