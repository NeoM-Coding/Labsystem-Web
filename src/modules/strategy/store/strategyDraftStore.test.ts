import { describe, expect, it } from 'vitest'
import {
  createEmptyControlAction,
  createEmptyReportAction,
  createEmptyDeviceCondition,
  createEmptyTimeCondition,
  createStrategyDraft,
  deviceGroupReferences,
  renameDeviceConditionGroup,
  renameTimeConditionGroup,
  serializeStrategyDraft,
  timeGroupReferences,
  validateStrategyDraft,
} from './strategyDraftStore'

describe('strategyDraftStore', () => {
  it('round trips timetable rule snapshots independently and rejects empty rules', () => {
    const draft = createStrategyDraft(null)
    draft.timeConditionGroups[0] = {
      groupId: '课表', sourceType: 'TIMETABLE', conditions: [],
      timetable: { laboratoryId: 'lab', semesterId: 'semester', semesterStartDate: '2026-09-01',
        semesterEndDate: '2027-01-15', zoneId: 'Asia/Shanghai', rules: [{ ruleId: 'course',
          sourceTimetableId: 'source', courseName: '实验', teacherName: '教师', startWeek: 1,
          endWeek: 16, weekType: 'Single', weekday: 3, startTime: '08:00:00', endTime: '09:40:00' }] },
    }
    const serialized = serializeStrategyDraft(draft)
    const reopened = createStrategyDraft(JSON.parse(JSON.stringify(serialized)))
    expect(reopened.timeConditionGroups).toEqual(serialized.timeConditionGroups)
    reopened.timeConditionGroups[0].timetable!.rules[0].startTime = '09:00:00'
    expect(serialized.timeConditionGroups[0].timetable!.rules[0].startTime).toBe('08:00:00')
    reopened.timeConditionGroups[0].timetable!.rules = []
    expect(validateStrategyDraft(reopened).some((issue) => issue.message.includes('空课表不能保存'))).toBe(true)
  })
  it('creates safe disabled defaults with always groups', () => {
    const draft = createStrategyDraft(null)
    expect(draft.enabled).toBe(false)
    expect(draft.deviceConditionGroups[0].conditions).toEqual([])
    expect(draft.timeConditionGroups[0].conditions).toEqual([])
    expect(draft.actionGroups[0]).toMatchObject({
      deviceConditionGroupId: '始终满足',
      timeConditionGroupId: '始终满足',
      triggerMode: 'EDGE',
    })
  })

  it('renames groups and updates action references atomically', () => {
    const draft = createStrategyDraft(null)
    renameDeviceConditionGroup(draft, '始终满足', '室温过高')
    renameTimeConditionGroup(draft, '始终满足', '工作时间')
    expect(deviceGroupReferences(draft, '室温过高')).toEqual(['执行动作 1'])
    expect(timeGroupReferences(draft, '工作时间')).toEqual(['执行动作 1'])
  })

  it('serializes backend values and strips UI keys', () => {
    const draft = createStrategyDraft(null)
    draft.runtimeId = 'night-rule'
    draft.deviceConditionGroups[0].conditions.push({
      ...createEmptyDeviceCondition('AirCondition'),
      deviceId: 'air-1',
      field: 'mode',
      value: 'Heating',
    })
    expect(createEmptyTimeCondition()).not.toHaveProperty('timePoint')
    draft.timeConditionGroups[0].conditions.push(createEmptyTimeCondition())
    draft.actionGroups[0].actions.push(createEmptyControlAction('AirCondition'))
    const revision = serializeStrategyDraft(draft)
    expect(revision.deviceConditionGroups[0].conditions[0].value).toBe('Heating')
    expect(revision.actionGroups[0].actions[0]).not.toHaveProperty('_key')
    expect(revision.actionGroups[0].triggerMode).toBe('EDGE')
  })

  it('validates cross-midnight windows but rejects equal times', () => {
    const draft = createStrategyDraft(null)
    draft.runtimeId = 'night-rule'
    const time = createEmptyTimeCondition()
    time.startTime = '22:00:00'
    time.endTime = '06:00:00'
    draft.timeConditionGroups[0].conditions.push(time)
    const action = createEmptyControlAction('AirCondition')
    if (action.type !== 'Control') throw new Error('expected control action')
    draft.actionGroups[0].actions.push({
      ...action,
      control: {
        ...action.control,
        deviceId: 'air-1',
      },
    })
    expect(validateStrategyDraft(draft).some((issue) => issue.message.includes('开始和结束'))).toBe(false)
    time.endTime = '22:00:00'
    expect(validateStrategyDraft(draft).some((issue) => issue.message.includes('开始和结束'))).toBe(true)
  })

  it('validates and serializes editable report actions', () => {
    const draft = createStrategyDraft(null)
    draft.runtimeId = 'report-rule'
    const report = createEmptyReportAction()
    if (report.type !== 'Report') throw new Error('expected report action')
    report.content = '  温度告警  '
    report.userIds = ['user-1', ' user-1 ', '', 'contact-1']
    report.reportTypes = ['SMS']
    draft.actionGroups[0].actions.push(report)

    expect(validateStrategyDraft(draft)).toEqual([])
    const serialized = serializeStrategyDraft(draft).actionGroups[0].actions[0]
    expect(serialized).toMatchObject({
      type: 'Report',
      content: '温度告警',
      userIds: ['user-1', 'contact-1'],
      reportTypes: ['SMS'],
    })
  })
  it('accepts time points and requires their time', () => {
    const draft = createStrategyDraft(null)
    draft.runtimeId = 'legacy'
    draft.timeConditionGroups[0].conditions.push({
      ...createEmptyTimeCondition(),
      type: 'TIME_POINT',
      timePoint: '08:00:00',
      startTime: null,
      endTime: null,
    })
    expect(validateStrategyDraft(draft).some((issue) => issue.message.includes('时间点'))).toBe(false)
    draft.timeConditionGroups[0].conditions[0].timePoint = null
    expect(validateStrategyDraft(draft).some((issue) => issue.message.includes('请设置时间点'))).toBe(true)
  })

})
