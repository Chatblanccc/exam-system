// 自动评分逻辑

import { Answer, Question, ExamSubmission, Exam } from '@prisma/client'

interface SubmissionWithDetails extends ExamSubmission {
  answers: Answer[]
  exam: Exam & {
    questions: Question[]
  }
}

interface GradedAnswer {
  id: string
  isCorrect: boolean
  scoreEarned: number
}

interface GradingResult {
  totalScore: number
  correctCount: number
  answers: GradedAnswer[]
}

/**
 * 对学生提交的答案进行评分
 * @param submission 包含答案和题目的提交记录
 * @returns 评分结果
 */
export async function gradeSubmission(
  submission: SubmissionWithDetails
): Promise<GradingResult> {
  const { answers, exam } = submission
  const { questions } = exam

  // 创建题目ID到题目的映射
  const questionMap = new Map<string, Question>()
  questions.forEach((q) => questionMap.set(q.id, q))

  let totalScore = 0
  let correctCount = 0
  const gradedAnswers: GradedAnswer[] = []

  for (const answer of answers) {
    const question = questionMap.get(answer.questionId)

    if (!question) {
      gradedAnswers.push({
        id: answer.id,
        isCorrect: false,
        scoreEarned: 0,
      })
      continue
    }

    const isCorrect = checkAnswer(
      answer.studentAnswer,
      question.correctAnswer,
      question.type
    )

    const scoreEarned = isCorrect ? question.score : 0

    if (isCorrect) {
      correctCount++
      totalScore += scoreEarned
    }

    gradedAnswers.push({
      id: answer.id,
      isCorrect,
      scoreEarned,
    })
  }

  return {
    totalScore,
    correctCount,
    answers: gradedAnswers,
  }
}

/**
 * 检查答案是否正确
 * @param studentAnswer 学生答案
 * @param correctAnswer 正确答案
 * @param questionType 题目类型
 * @returns 是否正确
 */
function checkAnswer(
  studentAnswer: string | null,
  correctAnswer: string,
  questionType: string
): boolean {
  if (!studentAnswer) {
    return false
  }

  // 标准化答案（去除空格，转大写）
  const normalizedStudent = studentAnswer.trim().toUpperCase()
  const normalizedCorrect = correctAnswer.trim().toUpperCase()

  if (questionType === 'SINGLE_CHOICE') {
    // 单选题：直接比较选项字母
    return normalizedStudent === normalizedCorrect
  }

  if (questionType === 'TRUE_FALSE') {
    // 判断题：统一转换为 √ 或 ×
    const studentNormalized = normalizeTrueFalse(studentAnswer)
    const correctNormalized = normalizeTrueFalse(correctAnswer)
    return studentNormalized === correctNormalized
  }

  return false
}

/**
 * 标准化判断题答案
 */
function normalizeTrueFalse(answer: string): string {
  const trimmed = answer.trim()

  // 正确/True 的表示
  if (['√', '✓', 'T', 'TRUE', '对', '正确', '1', 'YES'].includes(trimmed.toUpperCase())) {
    return '√'
  }

  // 错误/False 的表示
  if (['×', '✗', 'X', 'F', 'FALSE', '错', '错误', '0', 'NO'].includes(trimmed.toUpperCase())) {
    return '×'
  }

  return trimmed
}

/**
 * 计算成绩统计数据
 */
export function calculateStatistics(scores: number[]): {
  average: number
  highest: number
  lowest: number
  median: number
} {
  if (scores.length === 0) {
    return { average: 0, highest: 0, lowest: 0, median: 0 }
  }

  const sorted = [...scores].sort((a, b) => a - b)
  const sum = scores.reduce((acc, val) => acc + val, 0)

  return {
    average: Math.round((sum / scores.length) * 100) / 100,
    highest: sorted[sorted.length - 1],
    lowest: sorted[0],
    median:
      sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)],
  }
}

/**
 * 计算分数分布
 */
export function calculateScoreDistribution(
  scores: number[],
  maxScore: number
): { range: string; count: number }[] {
  // 按 10% 分段
  const ranges = [
    { min: 0, max: 0.6, label: '0-60%' },
    { min: 0.6, max: 0.7, label: '60-70%' },
    { min: 0.7, max: 0.8, label: '70-80%' },
    { min: 0.8, max: 0.9, label: '80-90%' },
    { min: 0.9, max: 1.01, label: '90-100%' },
  ]

  const distribution = ranges.map((range) => ({
    range: range.label,
    count: scores.filter((s) => {
      const percentage = s / maxScore
      return percentage >= range.min && percentage < range.max
    }).length,
  }))

  return distribution
}
