// 单个考试管理 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取考试详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id } = await params
    const role = session.user.role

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
            orderNum: true,
            score: true,
            // 只有教师可以看到正确答案
            ...(role === 'TEACHER' || role === 'ADMIN'
              ? { correctAnswer: true }
              : {}),
          },
        },
        teacher: {
          select: { name: true },
        },
        _count: {
          select: { submissions: true },
        },
      },
    })

    if (!exam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    // 学生只能访问已发布的考试
    if (role === 'STUDENT' && !exam.isPublished) {
      return NextResponse.json({ error: '考试尚未发布' }, { status: 403 })
    }

    // 如果是学生，检查是否已有提交记录
    let submission = null
    if (role === 'STUDENT') {
      submission = await prisma.examSubmission.findUnique({
        where: {
          examId_studentId: {
            examId: id,
            studentId: session.user.id,
          },
        },
        include: {
          answers: true,
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        ...exam,
        submission,
      },
    })
  } catch (error) {
    console.error('获取考试详情失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}

// 更新考试
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    // 验证考试所有权
    const existingExam = await prisma.exam.findUnique({
      where: { id },
    })

    if (!existingExam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    if (existingExam.teacherId !== session.user.id) {
      return NextResponse.json({ error: '无权修改此考试' }, { status: 403 })
    }

    const { title, description, timeLimitMinutes, isTimed, startTime, endTime, isPublished } = body

    const exam = await prisma.exam.update({
      where: { id },
      data: {
        title,
        description,
        timeLimitMinutes: isTimed ? timeLimitMinutes : null,
        isTimed,
        startTime: startTime ? new Date(startTime) : null,
        endTime: endTime ? new Date(endTime) : null,
        isPublished,
      },
    })

    return NextResponse.json({
      success: true,
      data: exam,
      message: '考试更新成功',
    })
  } catch (error) {
    console.error('更新考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}

// 删除考试
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id } = await params

    // 验证考试所有权
    const existingExam = await prisma.exam.findUnique({
      where: { id },
    })

    if (!existingExam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    if (existingExam.teacherId !== session.user.id) {
      return NextResponse.json({ error: '无权删除此考试' }, { status: 403 })
    }

    await prisma.exam.delete({
      where: { id },
    })

    return NextResponse.json({
      success: true,
      message: '考试删除成功',
    })
  } catch (error) {
    console.error('删除考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
