// 考试成绩分析 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取考试的详细成绩分析
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id } = await params

    // 获取考试信息
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderNum: 'asc' },
          select: {
            id: true,
            type: true,
            content: true,
            options: true,
            correctAnswer: true,
            score: true,
            orderNum: true,
          },
        },
        submissions: {
          where: { status: 'GRADED' },
          include: {
            student: {
              select: {
                id: true,
                name: true,
                username: true,
              },
            },
            answers: {
              include: {
                question: {
                  select: {
                    id: true,
                    orderNum: true,
                    correctAnswer: true,
                    score: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!exam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    // 检查是否是该教师的考试
    if (exam.teacherId !== session.user.id) {
      return NextResponse.json({ error: '无权访问此考试' }, { status: 403 })
    }

    const submissions = exam.submissions
    const questions = exam.questions

    // 基础统计
    const totalStudents = submissions.length
    const scores = submissions.map((s) => s.totalScore || 0)
    
    // 成绩统计
    const maxScore = scores.length > 0 ? Math.max(...scores) : 0
    const minScore = scores.length > 0 ? Math.min(...scores) : 0
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
    
    // 及格率 (60%)
    const passLine = exam.totalScore * 0.6
    const passCount = scores.filter((s) => s >= passLine).length
    const passRate = totalStudents > 0 ? (passCount / totalStudents) * 100 : 0

    // 优秀率 (90%)
    const excellentLine = exam.totalScore * 0.9
    const excellentCount = scores.filter((s) => s >= excellentLine).length
    const excellentRate = totalStudents > 0 ? (excellentCount / totalStudents) * 100 : 0

    // 分数段分布
    const scoreDistribution = [
      { range: '0-59', label: '不及格', count: 0, percentage: 0 },
      { range: '60-69', label: '及格', count: 0, percentage: 0 },
      { range: '70-79', label: '中等', count: 0, percentage: 0 },
      { range: '80-89', label: '良好', count: 0, percentage: 0 },
      { range: '90-100', label: '优秀', count: 0, percentage: 0 },
    ]

    scores.forEach((score) => {
      const percentage = (score / exam.totalScore) * 100
      if (percentage < 60) scoreDistribution[0].count++
      else if (percentage < 70) scoreDistribution[1].count++
      else if (percentage < 80) scoreDistribution[2].count++
      else if (percentage < 90) scoreDistribution[3].count++
      else scoreDistribution[4].count++
    })

    scoreDistribution.forEach((d) => {
      d.percentage = totalStudents > 0 ? (d.count / totalStudents) * 100 : 0
    })

    // 每道题的正确率分析
    const questionAnalysis = questions.map((question) => {
      const answers = submissions.flatMap((s) =>
        s.answers.filter((a) => a.questionId === question.id)
      )
      const totalAnswers = answers.length
      const correctAnswers = answers.filter((a) => a.isCorrect).length
      const correctRate = totalAnswers > 0 ? (correctAnswers / totalAnswers) * 100 : 0

      // 选项分布（仅单选题）
      let optionDistribution: { option: string; count: number; percentage: number }[] = []
      if (question.type === 'SINGLE_CHOICE' && question.options) {
        const optionCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
        answers.forEach((a) => {
          if (a.answer && optionCounts.hasOwnProperty(a.answer)) {
            optionCounts[a.answer]++
          }
        })
        optionDistribution = Object.entries(optionCounts).map(([option, count]) => ({
          option,
          count,
          percentage: totalAnswers > 0 ? (count / totalAnswers) * 100 : 0,
        }))
      }

      // 判断题分布
      let trueFalseDistribution: { answer: string; count: number; percentage: number }[] = []
      if (question.type === 'TRUE_FALSE') {
        const tfCounts: Record<string, number> = { '√': 0, '×': 0 }
        answers.forEach((a) => {
          if (a.answer && tfCounts.hasOwnProperty(a.answer)) {
            tfCounts[a.answer]++
          }
        })
        trueFalseDistribution = Object.entries(tfCounts).map(([answer, count]) => ({
          answer,
          count,
          percentage: totalAnswers > 0 ? (count / totalAnswers) * 100 : 0,
        }))
      }

      return {
        id: question.id,
        orderNum: question.orderNum,
        type: question.type,
        content: question.content.length > 50 ? question.content.substring(0, 50) + '...' : question.content,
        fullContent: question.content,
        options: question.options,
        correctAnswer: question.correctAnswer,
        score: question.score,
        totalAnswers,
        correctAnswers,
        correctRate,
        optionDistribution,
        trueFalseDistribution,
      }
    })

    // 学生成绩排名
    const studentRanking = submissions
      .map((s) => ({
        id: s.student.id,
        name: s.student.name,
        username: s.student.username,
        score: s.totalScore || 0,
        submitTime: s.submitTime,
        correctCount: s.answers.filter((a) => a.isCorrect).length,
        totalQuestions: questions.length,
      }))
      .sort((a, b) => b.score - a.score)
      .map((student, index) => ({
        ...student,
        rank: index + 1,
      }))

    // 难度分析（按正确率排序）
    const difficultyAnalysis = [...questionAnalysis]
      .sort((a, b) => a.correctRate - b.correctRate)
      .map((q, index) => ({
        ...q,
        difficulty: q.correctRate < 40 ? '困难' : q.correctRate < 70 ? '中等' : '简单',
        difficultyRank: index + 1,
      }))

    return NextResponse.json({
      success: true,
      data: {
        exam: {
          id: exam.id,
          title: exam.title,
          totalScore: exam.totalScore,
          questionCount: questions.length,
        },
        overview: {
          totalStudents,
          maxScore,
          minScore,
          avgScore: Math.round(avgScore * 100) / 100,
          passCount,
          passRate: Math.round(passRate * 100) / 100,
          excellentCount,
          excellentRate: Math.round(excellentRate * 100) / 100,
        },
        scoreDistribution,
        questionAnalysis,
        difficultyAnalysis,
        studentRanking,
      },
    })
  } catch (error) {
    console.error('获取成绩分析失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
