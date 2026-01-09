// Word 文件上传和解析 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { parseWordDocument, validateQuestions } from '@/lib/wordParser'

export async function POST(request: NextRequest) {
  try {
    // 验证用户身份
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    // 获取上传的文件
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: '请选择要上传的文件' }, { status: 400 })
    }

    // 验证文件类型
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: '只支持 .doc 和 .docx 格式的 Word 文档' },
        { status: 400 }
      )
    }

    // 验证文件大小（最大 10MB）
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: '文件大小不能超过 10MB' }, { status: 400 })
    }

    // 读取文件内容
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // 解析 Word 文档
    const parseResult = await parseWordDocument(buffer)

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: '解析文档失败',
          details: parseResult.errors,
        },
        { status: 400 }
      )
    }

    // 验证解析后的题目
    const validationErrors = validateQuestions(parseResult.questions)
    if (validationErrors.length > 0) {
      return NextResponse.json(
        {
          error: '题目验证失败',
          details: validationErrors,
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      questions: parseResult.questions,
      totalQuestions: parseResult.questions.length,
      message: `成功解析 ${parseResult.questions.length} 道题目`,
    })
  } catch (error) {
    console.error('文件上传处理失败:', error)
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    )
  }
}
