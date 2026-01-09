// 数据库初始化种子数据
// 运行命令: npx prisma db seed

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('开始初始化数据库...')

  // 创建管理员账号
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: adminPassword,
      name: '系统管理员',
      role: 'ADMIN',
    },
  })
  console.log('管理员账号创建成功:', admin.username)

  // 创建教师账号
  const teacherPassword = await bcrypt.hash('teacher123', 10)
  const teacher = await prisma.user.upsert({
    where: { username: 'teacher' },
    update: {},
    create: {
      username: 'teacher',
      password: teacherPassword,
      name: '张老师',
      role: 'TEACHER',
    },
  })
  console.log('教师账号创建成功:', teacher.username)

  // 创建学生账号
  const studentPassword = await bcrypt.hash('student123', 10)
  const student = await prisma.user.upsert({
    where: { username: 'student' },
    update: {},
    create: {
      username: 'student',
      password: studentPassword,
      name: '李同学',
      role: 'STUDENT',
    },
  })
  console.log('学生账号创建成功:', student.username)

  // 创建示例考试
  const exam = await prisma.exam.create({
    data: {
      title: '计算机基础测试',
      description: '这是一份计算机基础知识测试题',
      isTimed: true,
      timeLimitMinutes: 30,
      isPublished: true,
      totalScore: 15,
      teacherId: teacher.id,
      questions: {
        create: [
          {
            type: 'SINGLE_CHOICE',
            content: 'CPU 的中文名称是什么？',
            options: [
              'A. 中央处理器',
              'B. 内存',
              'C. 硬盘',
              'D. 显卡',
            ],
            correctAnswer: 'A',
            orderNum: 1,
            score: 2,
          },
          {
            type: 'SINGLE_CHOICE',
            content: '以下哪个不是编程语言？',
            options: [
              'A. Python',
              'B. Java',
              'C. HTML',
              'D. C++',
            ],
            correctAnswer: 'C',
            orderNum: 2,
            score: 2,
          },
          {
            type: 'SINGLE_CHOICE',
            content: '1KB 等于多少字节？',
            options: [
              'A. 1000',
              'B. 1024',
              'C. 512',
              'D. 2048',
            ],
            correctAnswer: 'B',
            orderNum: 3,
            score: 2,
          },
          {
            type: 'TRUE_FALSE',
            content: 'Windows 是一种操作系统。',
            correctAnswer: '√',
            orderNum: 4,
            score: 1,
          },
          {
            type: 'TRUE_FALSE',
            content: 'RAM 是只读存储器。',
            correctAnswer: '×',
            orderNum: 5,
            score: 1,
          },
          {
            type: 'SINGLE_CHOICE',
            content: '以下哪个是数据库管理系统？',
            options: [
              'A. MySQL',
              'B. Photoshop',
              'C. Word',
              'D. Chrome',
            ],
            correctAnswer: 'A',
            orderNum: 6,
            score: 2,
          },
          {
            type: 'TRUE_FALSE',
            content: 'HTTP 是一种网络通信协议。',
            correctAnswer: '√',
            orderNum: 7,
            score: 1,
          },
          {
            type: 'SINGLE_CHOICE',
            content: '计算机病毒是一种：',
            options: [
              'A. 程序',
              'B. 细菌',
              'C. 硬件',
              'D. 电流',
            ],
            correctAnswer: 'A',
            orderNum: 8,
            score: 2,
          },
          {
            type: 'TRUE_FALSE',
            content: 'SSD 比 HDD 的读写速度更快。',
            correctAnswer: '√',
            orderNum: 9,
            score: 1,
          },
          {
            type: 'TRUE_FALSE',
            content: 'IPv4 地址由 6 组数字组成。',
            correctAnswer: '×',
            orderNum: 10,
            score: 1,
          },
        ],
      },
    },
  })
  console.log('示例考试创建成功:', exam.title)

  console.log('\n====== 初始化完成 ======')
  console.log('默认账号信息:')
  console.log('管理员: admin / admin123')
  console.log('教师: teacher / teacher123')
  console.log('学生: student / student123')
}

main()
  .catch((e) => {
    console.error('初始化失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
