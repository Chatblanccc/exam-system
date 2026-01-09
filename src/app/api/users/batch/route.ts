// 批量创建用户 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'

interface BatchUserData {
  username: string
  password: string
  name: string
}

// 批量创建学生账号
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const body = await request.json()
    const { users, defaultPassword, prefix, startNumber, count, namePrefix } = body

    let usersToCreate: BatchUserData[] = []

    // 方式一：直接传入用户列表
    if (users && Array.isArray(users)) {
      usersToCreate = users
    }
    // 方式二：按规则批量生成
    else if (prefix && startNumber !== undefined && count) {
      for (let i = 0; i < count; i++) {
        const num = startNumber + i
        const paddedNum = String(num).padStart(3, '0')
        usersToCreate.push({
          username: `${prefix}${paddedNum}`,
          password: defaultPassword || '123456',
          name: namePrefix ? `${namePrefix}${paddedNum}` : `学生${paddedNum}`,
        })
      }
    } else {
      return NextResponse.json({ error: '请提供用户列表或生成规则' }, { status: 400 })
    }

    if (usersToCreate.length === 0) {
      return NextResponse.json({ error: '没有要创建的用户' }, { status: 400 })
    }

    if (usersToCreate.length > 500) {
      return NextResponse.json({ error: '单次最多创建 500 个用户' }, { status: 400 })
    }

    // 检查用户名是否已存在
    const usernames = usersToCreate.map((u) => u.username)
    const existingUsers = await prisma.user.findMany({
      where: { username: { in: usernames } },
      select: { username: true },
    })

    const existingUsernames = new Set(existingUsers.map((u) => u.username))
    const duplicateUsernames = usernames.filter((u) => existingUsernames.has(u))

    if (duplicateUsernames.length > 0) {
      return NextResponse.json(
        {
          error: `以下用户名已存在: ${duplicateUsernames.slice(0, 10).join(', ')}${
            duplicateUsernames.length > 10 ? ` 等 ${duplicateUsernames.length} 个` : ''
          }`,
        },
        { status: 400 }
      )
    }

    // 批量加密密码并创建用户
    const createdUsers: { username: string; password: string; name: string }[] = []

    for (const user of usersToCreate) {
      const hashedPassword = await bcrypt.hash(user.password, 10)
      await prisma.user.create({
        data: {
          username: user.username,
          password: hashedPassword,
          name: user.name,
          role: 'STUDENT',
        },
      })
      createdUsers.push({
        username: user.username,
        password: user.password, // 返回原始密码供导出
        name: user.name,
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        count: createdUsers.length,
        users: createdUsers,
      },
      message: `成功创建 ${createdUsers.length} 个学生账号`,
    })
  } catch (error) {
    console.error('批量创建用户失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
