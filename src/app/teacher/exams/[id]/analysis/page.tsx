'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardBody, Button } from '@/components/ui'

interface QuestionAnalysis {
  id: string
  orderNum: number
  type: string
  content: string
  fullContent: string
  options: string[] | null
  correctAnswer: string
  score: number
  totalAnswers: number
  correctAnswers: number
  correctRate: number
  optionDistribution: { option: string; count: number; percentage: number }[]
  trueFalseDistribution: { answer: string; count: number; percentage: number }[]
  difficulty?: string
  difficultyRank?: number
}

interface StudentRanking {
  id: string
  name: string
  username: string
  score: number
  submitTime: string | null
  correctCount: number
  totalQuestions: number
  rank: number
}

interface AnalysisData {
  exam: {
    id: string
    title: string
    totalScore: number
    questionCount: number
  }
  overview: {
    totalStudents: number
    maxScore: number
    minScore: number
    avgScore: number
    passCount: number
    passRate: number
    excellentCount: number
    excellentRate: number
  }
  scoreDistribution: {
    range: string
    label: string
    count: number
    percentage: number
  }[]
  questionAnalysis: QuestionAnalysis[]
  difficultyAnalysis: QuestionAnalysis[]
  studentRanking: StudentRanking[]
}

export default function ExamAnalysisPage() {
  const params = useParams()
  const router = useRouter()
  const [data, setData] = useState<AnalysisData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'questions' | 'students' | 'difficulty'>('overview')
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null)

  useEffect(() => {
    if (params.id) {
      fetchAnalysis()
    }
  }, [params.id])

  const fetchAnalysis = async () => {
    try {
      const res = await fetch(`/api/exams/${params.id}/analysis`)
      const result = await res.json()
      if (result.success) {
        setData(result.data)
      }
    } catch (error) {
      console.error('获取分析数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const exportAnalysis = () => {
    if (!data) return

    const BOM = '\uFEFF'
    let csvContent = BOM

    // 概览数据
    csvContent += '=== 成绩概览 ===\n'
    csvContent += `考试名称,${data.exam.title}\n`
    csvContent += `总分,${data.exam.totalScore}\n`
    csvContent += `参考人数,${data.overview.totalStudents}\n`
    csvContent += `最高分,${data.overview.maxScore}\n`
    csvContent += `最低分,${data.overview.minScore}\n`
    csvContent += `平均分,${data.overview.avgScore}\n`
    csvContent += `及格率,${data.overview.passRate}%\n`
    csvContent += `优秀率,${data.overview.excellentRate}%\n\n`

    // 成绩分布
    csvContent += '=== 成绩分布 ===\n'
    csvContent += '分数段,人数,占比\n'
    data.scoreDistribution.forEach((d) => {
      csvContent += `${d.label}(${d.range}),${d.count},${d.percentage.toFixed(1)}%\n`
    })
    csvContent += '\n'

    // 学生排名
    csvContent += '=== 学生排名 ===\n'
    csvContent += '排名,姓名,学号,得分,正确题数\n'
    data.studentRanking.forEach((s) => {
      csvContent += `${s.rank},${s.name},${s.username},${s.score},${s.correctCount}/${s.totalQuestions}\n`
    })
    csvContent += '\n'

    // 题目分析
    csvContent += '=== 题目分析 ===\n'
    csvContent += '题号,类型,正确率,难度,正确答案\n'
    data.questionAnalysis.forEach((q) => {
      const type = q.type === 'SINGLE_CHOICE' ? '单选题' : '判断题'
      const difficulty = q.correctRate < 40 ? '困难' : q.correctRate < 70 ? '中等' : '简单'
      csvContent += `${q.orderNum},${type},${q.correctRate.toFixed(1)}%,${difficulty},${q.correctAnswer}\n`
    })

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${data.exam.title}_成绩分析.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">暂无分析数据</p>
        <Button className="mt-4" onClick={() => router.back()}>
          返回
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            返回考试详情
          </button>
          <h1 className="text-2xl font-bold text-slate-900">{data.exam.title} - 成绩分析</h1>
        </div>
        <Button onClick={exportAnalysis}>
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          导出分析报告
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-slate-900">{data.overview.totalStudents}</p>
            <p className="text-xs text-slate-500">参考人数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-blue-600">{data.overview.avgScore}</p>
            <p className="text-xs text-slate-500">平均分</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-green-600">{data.overview.maxScore}</p>
            <p className="text-xs text-slate-500">最高分</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-red-600">{data.overview.minScore}</p>
            <p className="text-xs text-slate-500">最低分</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-emerald-600">{data.overview.passRate}%</p>
            <p className="text-xs text-slate-500">及格率</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-purple-600">{data.overview.excellentRate}%</p>
            <p className="text-xs text-slate-500">优秀率</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-amber-600">{data.overview.passCount}</p>
            <p className="text-xs text-slate-500">及格人数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-indigo-600">{data.overview.excellentCount}</p>
            <p className="text-xs text-slate-500">优秀人数</p>
          </CardBody>
        </Card>
      </div>

      {/* 标签切换 */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'overview', label: '成绩分布' },
          { key: 'questions', label: '题目分析' },
          { key: 'difficulty', label: '难度分析' },
          { key: 'students', label: '学生排名' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
              activeTab === tab.key
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 成绩分布 */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 分数段分布图 */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">分数段分布</h3>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                {data.scoreDistribution.map((dist) => (
                  <div key={dist.range}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-600">
                        {dist.label} ({dist.range}分)
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {dist.count}人 ({dist.percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-6 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2 ${
                          dist.label === '优秀'
                            ? 'bg-gradient-to-r from-purple-500 to-purple-600'
                            : dist.label === '良好'
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                            : dist.label === '中等'
                            ? 'bg-gradient-to-r from-cyan-500 to-cyan-600'
                            : dist.label === '及格'
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600'
                            : 'bg-gradient-to-r from-red-500 to-red-600'
                        }`}
                        style={{ width: `${Math.max(dist.percentage, 5)}%` }}
                      >
                        {dist.percentage > 10 && (
                          <span className="text-xs text-white font-medium">
                            {dist.count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* 统计摘要 */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">考试概况</h3>
            </CardHeader>
            <CardBody>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <span className="text-slate-600">试卷总分</span>
                  <span className="font-semibold text-slate-900">{data.exam.totalScore} 分</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <span className="text-slate-600">题目数量</span>
                  <span className="font-semibold text-slate-900">{data.exam.questionCount} 题</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <span className="text-slate-600">参考人数</span>
                  <span className="font-semibold text-slate-900">{data.overview.totalStudents} 人</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <span className="text-slate-600">分数极差</span>
                  <span className="font-semibold text-slate-900">
                    {data.overview.maxScore - data.overview.minScore} 分
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-slate-600">及格线</span>
                  <span className="font-semibold text-slate-900">{data.exam.totalScore * 0.6} 分</span>
                </div>
              </div>

              {/* 饼图样式的及格/不及格比例 */}
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-medium text-slate-700 mb-4">及格情况</h4>
                <div className="flex items-center gap-6">
                  <div className="relative w-24 h-24">
                    <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#fee2e2"
                        strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="3"
                        strokeDasharray={`${data.overview.passRate}, 100`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900">
                        {data.overview.passRate.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                      <span className="text-sm text-slate-600">
                        及格：{data.overview.passCount} 人
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-200"></div>
                      <span className="text-sm text-slate-600">
                        不及格：{data.overview.totalStudents - data.overview.passCount} 人
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 题目分析 */}
      {activeTab === 'questions' && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">各题正确率分析</h3>
          </CardHeader>
          <CardBody className="p-0">
            <div className="divide-y divide-slate-100">
              {data.questionAnalysis.map((q) => (
                <div key={q.id} className="p-4">
                  <div
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => setExpandedQuestion(expandedQuestion === q.id ? null : q.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <span className="font-semibold text-slate-700">{q.orderNum}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 text-xs font-medium rounded ${
                              q.type === 'SINGLE_CHOICE'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {q.type === 'SINGLE_CHOICE' ? '单选' : '判断'}
                          </span>
                          <span className="text-sm text-slate-500">{q.score}分</span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">{q.content}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p
                          className={`text-lg font-bold ${
                            q.correctRate >= 70
                              ? 'text-green-600'
                              : q.correctRate >= 40
                              ? 'text-amber-600'
                              : 'text-red-600'
                          }`}
                        >
                          {q.correctRate.toFixed(1)}%
                        </p>
                        <p className="text-xs text-slate-500">
                          {q.correctAnswers}/{q.totalAnswers} 人答对
                        </p>
                      </div>
                      <svg
                        className={`w-5 h-5 text-slate-400 transition-transform ${
                          expandedQuestion === q.id ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>

                  {/* 展开详情 */}
                  {expandedQuestion === q.id && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="bg-slate-50 rounded-lg p-4 mb-4">
                        <p className="text-slate-700">{q.fullContent}</p>
                      </div>

                      {/* 单选题选项分布 */}
                      {q.type === 'SINGLE_CHOICE' && q.optionDistribution.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-slate-700 mb-3">选项分布</h4>
                          {q.optionDistribution.map((opt) => (
                            <div key={opt.option} className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium ${
                                  opt.option === q.correctAnswer
                                    ? 'bg-green-500 text-white'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {opt.option}
                              </div>
                              <div className="flex-1">
                                <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      opt.option === q.correctAnswer
                                        ? 'bg-green-500'
                                        : 'bg-slate-400'
                                    }`}
                                    style={{ width: `${opt.percentage}%` }}
                                  ></div>
                                </div>
                              </div>
                              <span className="text-sm text-slate-600 w-20 text-right">
                                {opt.count}人 ({opt.percentage.toFixed(1)}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 判断题分布 */}
                      {q.type === 'TRUE_FALSE' && q.trueFalseDistribution.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-slate-700 mb-3">答案分布</h4>
                          {q.trueFalseDistribution.map((opt) => (
                            <div key={opt.answer} className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg ${
                                  opt.answer === q.correctAnswer
                                    ? 'bg-green-500 text-white'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {opt.answer}
                              </div>
                              <div className="flex-1">
                                <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      opt.answer === q.correctAnswer
                                        ? 'bg-green-500'
                                        : 'bg-slate-400'
                                    }`}
                                    style={{ width: `${opt.percentage}%` }}
                                  ></div>
                                </div>
                              </div>
                              <span className="text-sm text-slate-600 w-20 text-right">
                                {opt.count}人 ({opt.percentage.toFixed(1)}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex items-center gap-2 text-sm">
                        <span className="text-slate-500">正确答案：</span>
                        <span className="font-medium text-green-600">{q.correctAnswer}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {/* 难度分析 */}
      {activeTab === 'difficulty' && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">题目难度排行（按正确率从低到高）</h3>
          </CardHeader>
          <CardBody className="p-0">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">难度排名</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">题号</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">题型</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">题目内容</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">正确率</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">难度</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.difficultyAnalysis.map((q, index) => (
                  <tr key={q.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          index < 3
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {index + 1}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900">第 {q.orderNum} 题</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded ${
                          q.type === 'SINGLE_CHOICE'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {q.type === 'SINGLE_CHOICE' ? '单选' : '判断'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 max-w-md truncate">
                      {q.content}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 rounded-full h-2">
                          <div
                            className={`h-full rounded-full ${
                              q.correctRate >= 70
                                ? 'bg-green-500'
                                : q.correctRate >= 40
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${q.correctRate}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium">{q.correctRate.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                          q.correctRate < 40
                            ? 'bg-red-100 text-red-700'
                            : q.correctRate < 70
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {q.correctRate < 40 ? '困难' : q.correctRate < 70 ? '中等' : '简单'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      {/* 学生排名 */}
      {activeTab === 'students' && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold">学生成绩排名</h3>
          </CardHeader>
          <CardBody className="p-0">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">排名</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">姓名</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">学号</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">得分</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">正确题数</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">正确率</th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">提交时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.studentRanking.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          student.rank === 1
                            ? 'bg-amber-400 text-white'
                            : student.rank === 2
                            ? 'bg-slate-400 text-white'
                            : student.rank === 3
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {student.rank}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{student.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{student.username}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-lg font-bold ${
                          student.score >= data.exam.totalScore * 0.9
                            ? 'text-purple-600'
                            : student.score >= data.exam.totalScore * 0.6
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {student.score}
                      </span>
                      <span className="text-slate-400 text-sm"> / {data.exam.totalScore}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {student.correctCount} / {student.totalQuestions}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 rounded-full h-2">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                              width: `${(student.correctCount / student.totalQuestions) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <span className="text-sm text-slate-600">
                          {((student.correctCount / student.totalQuestions) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {student.submitTime
                        ? new Date(student.submitTime).toLocaleString('zh-CN')
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
