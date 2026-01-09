// 类型定义文件

// 用户角色类型
export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT'

// 提交状态类型
export type SubmissionStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED'

// 题目类型
export type QuestionType = 'SINGLE_CHOICE' | 'TRUE_FALSE'

// 用户信息接口
export interface IUser {
  id: string
  username: string
  name: string
  role: Role
  createdAt: Date
  updatedAt: Date
}

// 考试接口
export interface IExam {
  id: string
  title: string
  description?: string | null
  timeLimitMinutes?: number | null
  isTimed: boolean
  startTime?: Date | null
  endTime?: Date | null
  isPublished: boolean
  totalScore: number
  teacherId: string
  createdAt: Date
  updatedAt: Date
}

// 题目接口
export interface IQuestion {
  id: string
  type: QuestionType
  content: string
  options?: string[] | null
  correctAnswer: string
  orderNum: number
  score: number
  examId: string
}

// 考试提交接口
export interface IExamSubmission {
  id: string
  examId: string
  studentId: string
  startTime: Date
  submitTime?: Date | null
  totalScore?: number | null
  status: SubmissionStatus
}

// 答案接口
export interface IAnswer {
  id: string
  submissionId: string
  questionId: string
  studentAnswer?: string | null
  isCorrect?: boolean | null
  scoreEarned?: number | null
}

// Word 文档解析后的题目结构
export interface ParsedQuestion {
  type: QuestionType
  content: string
  options?: string[]
  correctAnswer: string
  score?: number
}

// API 响应接口
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// 考试详情（包含题目）
export interface IExamWithQuestions extends IExam {
  questions: IQuestion[]
}

// 学生答题状态
export interface IStudentAnswer {
  questionId: string
  answer: string | null
}

// 成绩分析数据
export interface IScoreAnalysis {
  examId: string
  examTitle: string
  totalStudents: number
  submittedCount: number
  averageScore: number
  highestScore: number
  lowestScore: number
  scoreDistribution: {
    range: string
    count: number
  }[]
  questionAnalysis: {
    questionId: string
    questionContent: string
    correctRate: number
  }[]
}
