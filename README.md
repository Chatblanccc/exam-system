# 在线考试系统

基于 Next.js 14 + Tailwind CSS + PostgreSQL 构建的在线考试系统，支持教师上传 Word 试卷、学生在线答题、自动评分等功能。

## 功能特性

### 学生端
- 📝 在线答题（单选题、判断题）
- 📊 题号导航，快速跳转
- ⏰ 限时考试倒计时
- 📈 查看考试成绩和统计

### 教师端
- 📄 上传 Word 文档自动解析题目
- ✏️ 创建和管理考试
- 🎯 发布/取消发布考试
- 📊 查看成绩分析

### 管理员端
- 👥 用户管理（创建/编辑/删除用户）
- 📋 考试概览

## 技术栈

- **前端框架**: Next.js 14 (App Router)
- **样式**: Tailwind CSS
- **数据库**: PostgreSQL
- **ORM**: Prisma
- **认证**: NextAuth.js v5
- **Word 解析**: mammoth.js

## 快速开始

### 环境要求

- Node.js 18+
- PostgreSQL 14+

### 安装步骤

1. **安装依赖**

```bash
npm install
```

2. **配置数据库**

创建 `.env` 文件（或修改已有的）：

```env
DATABASE_URL="postgresql://用户名:密码@localhost:5432/exam_system?schema=public"
NEXTAUTH_SECRET="your-super-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

3. **初始化数据库**

```bash
# 生成 Prisma 客户端
npm run db:generate

# 推送数据库结构
npm run db:push

# 初始化种子数据（创建默认用户）
npm run db:seed
```

4. **启动开发服务器**

```bash
npm run dev
```

5. **访问系统**

打开浏览器访问 [http://localhost:3000](http://localhost:3000)

## 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 教师 | teacher | teacher123 |
| 学生 | student | student123 |

## Word 试卷格式

教师上传的 Word 文档需按以下格式编写：

```
【单选题】
1. 题目内容？
A. 选项A
B. 选项B
C. 选项C
D. 选项D
答案：A

2. 第二道单选题？
A. 选项A
B. 选项B
C. 选项C
D. 选项D
答案：B

【判断题】
1. 这是一道判断题的内容。
答案：√

2. 这是第二道判断题。
答案：×
```

## 项目结构

```
exam-system/
├── prisma/
│   ├── schema.prisma      # 数据库模型
│   └── seed.ts            # 种子数据
├── src/
│   ├── app/
│   │   ├── api/           # API 路由
│   │   ├── admin/         # 管理员页面
│   │   ├── teacher/       # 教师页面
│   │   ├── student/       # 学生页面
│   │   └── login/         # 登录页面
│   ├── components/
│   │   ├── ui/            # 通用 UI 组件
│   │   ├── exam/          # 考试相关组件
│   │   ├── teacher/       # 教师端组件
│   │   └── layout/        # 布局组件
│   ├── lib/
│   │   ├── prisma.ts      # Prisma 客户端
│   │   ├── auth.ts        # 认证配置
│   │   ├── wordParser.ts  # Word 解析
│   │   └── grading.ts     # 评分逻辑
│   └── types/             # TypeScript 类型
└── package.json
```

## 常用命令

```bash
# 开发
npm run dev

# 构建
npm run build

# 启动生产环境
npm start

# 数据库
npm run db:generate   # 生成 Prisma 客户端
npm run db:push       # 推送数据库结构
npm run db:migrate    # 创建迁移
npm run db:seed       # 初始化种子数据
npm run db:studio     # 打开 Prisma Studio
```

## 注意事项

1. 首次运行前请确保 PostgreSQL 数据库已启动
2. 修改 `.env` 中的数据库连接字符串
3. 生产环境请修改 `NEXTAUTH_SECRET` 为随机安全字符串
4. Word 解析仅支持 `.docx` 格式，`.doc` 格式可能不完全兼容

## 许可证

MIT
