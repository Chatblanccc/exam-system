// Word 文档解析逻辑
// 使用 mammoth.js 将 Word 文档转换为 HTML（保留图片），然后解析题目

import mammoth from 'mammoth'

export interface ParsedQuestion {
  type: 'SINGLE_CHOICE' | 'TRUE_FALSE'
  content: string
  contentHtml?: string // HTML 格式内容（包含图片）
  images?: string[] // 图片 base64 数组
  options?: string[]
  optionsHtml?: string[] // 选项 HTML（可能包含图片）
  correctAnswer: string
  score: number
}

export interface ParseResult {
  success: boolean
  questions: ParsedQuestion[]
  errors: string[]
  images: Map<string, string> // 图片映射：src -> base64
}

/**
 * 解析 Word 文档并提取题目（支持图片）
 * @param buffer Word 文档的 Buffer
 * @returns 解析结果
 */
export async function parseWordDocument(buffer: Buffer): Promise<ParseResult> {
  const errors: string[] = []
  const questions: ParsedQuestion[] = []
  const imageMap = new Map<string, string>()

  try {
    // 配置 mammoth 将图片转为 base64
    const options = {
      convertImage: mammoth.images.imgElement(async (image) => {
        const imageBuffer = await image.read()
        const base64 = imageBuffer.toString('base64')
        const mimeType = image.contentType || 'image/png'
        const dataUri = `data:${mimeType};base64,${base64}`
        
        // 生成唯一 ID
        const imageId = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        imageMap.set(imageId, dataUri)
        
        return {
          src: dataUri,
          alt: imageId,
        }
      }),
    }

    // 同时获取 HTML（包含图片）和纯文本（用于解析结构）
    const htmlResult = await mammoth.convertToHtml({ buffer }, options)
    const textResult = await mammoth.extractRawText({ buffer })
    
    const html = htmlResult.value
    const text = textResult.value

    console.log('=== 原始文本 ===')
    console.log(text)

    // 查找单选题部分 - 支持多种格式
    const singleChoiceMatch = text.match(/【单选题】([\s\S]*?)(?=【判断题】|【填空题】|【问答题】|$)/i)
    const singleChoiceHtmlMatch = html.match(/【单选题】([\s\S]*?)(?=【判断题】|【填空题】|【问答题】|$)/i)
    
    if (singleChoiceMatch) {
      console.log('=== 找到单选题部分 ===')
      const parsed = parseSingleChoiceQuestions(
        singleChoiceMatch[1],
        singleChoiceHtmlMatch ? singleChoiceHtmlMatch[1] : ''
      )
      questions.push(...parsed.questions)
      errors.push(...parsed.errors)
    }

    // 查找判断题部分
    const trueFalseMatch = text.match(/【判断题】([\s\S]*?)(?=【单选题】|【填空题】|【问答题】|$)/i)
    const trueFalseHtmlMatch = html.match(/【判断题】([\s\S]*?)(?=【单选题】|【填空题】|【问答题】|$)/i)
    
    if (trueFalseMatch) {
      console.log('=== 找到判断题部分 ===')
      const parsed = parseTrueFalseQuestions(
        trueFalseMatch[1],
        trueFalseHtmlMatch ? trueFalseHtmlMatch[1] : ''
      )
      questions.push(...parsed.questions)
      errors.push(...parsed.errors)
    }

    if (questions.length === 0) {
      errors.push('未能解析出任何题目，请检查文档格式是否正确')
    }

    console.log(`=== 解析完成：${questions.length} 道题目 ===`)

    return {
      success: questions.length > 0,
      questions,
      errors,
      images: imageMap,
    }
  } catch (error) {
    console.error('解析文档失败:', error)
    return {
      success: false,
      questions: [],
      errors: [`解析文档失败: ${error instanceof Error ? error.message : '未知错误'}`],
      images: imageMap,
    }
  }
}

/**
 * 从 HTML 中提取图片
 */
function extractImagesFromHtml(html: string): string[] {
  const images: string[] = []
  const imgRegex = /<img[^>]+src="([^"]+)"[^>]*>/g
  let match

  while ((match = imgRegex.exec(html)) !== null) {
    if (match[1].startsWith('data:')) {
      images.push(match[1])
    }
  }

  return images
}

/**
 * 清理文本中的特殊字符（中点等）
 */
function cleanText(text: string): string {
  return text
    .replace(/[·•‧∙]/g, '') // 移除中点
    .replace(/\s+/g, ' ') // 多个空格合并
    .trim()
}

/**
 * 按"答案"分割文本，每个答案后面就是下一题的开始
 */
function splitByAnswer(text: string): string[] {
  const blocks: string[] = []
  
  // 按 "答案：X" 分割，但保留答案部分
  const parts = text.split(/(答案\s*[：:]\s*[ABCD√×对错正确错误TF✓✗])/i)
  
  let currentBlock = ''
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (/答案\s*[：:]/i.test(part)) {
      // 这是答案部分，加入当前块并完成
      currentBlock += part
      if (currentBlock.trim()) {
        blocks.push(currentBlock.trim())
      }
      currentBlock = ''
    } else {
      currentBlock += part
    }
  }
  
  // 处理最后一个块（如果有）
  if (currentBlock.trim()) {
    blocks.push(currentBlock.trim())
  }
  
  return blocks
}

/**
 * 从 HTML 中按"答案"分割，获取每道题的 HTML 块
 */
function splitHtmlByAnswer(html: string): string[] {
  const blocks: string[] = []
  
  // 按 "答案：X" 分割，但保留答案部分
  const parts = html.split(/(答案\s*[：:]\s*[ABCD√×对错正确错误TF✓✗])/i)
  
  let currentBlock = ''
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (/答案\s*[：:]/i.test(part)) {
      // 这是答案部分，加入当前块并完成
      currentBlock += part
      if (currentBlock.trim()) {
        blocks.push(currentBlock.trim())
      }
      currentBlock = ''
    } else {
      currentBlock += part
    }
  }
  
  return blocks
}

/**
 * 解析单选题（支持图片）
 */
function parseSingleChoiceQuestions(text: string, html: string): {
  questions: ParsedQuestion[]
  errors: string[]
} {
  const questions: ParsedQuestion[] = []
  const errors: string[] = []

  // 按答案分割题目块
  const textBlocks = splitByAnswer(text)
  const htmlBlocks = splitHtmlByAnswer(html)
  
  console.log(`单选题：共分割出 ${textBlocks.length} 个题目块`)

  for (let i = 0; i < textBlocks.length; i++) {
    const block = textBlocks[i]
    const htmlBlock = htmlBlocks[i] || ''
    
    console.log(`=== 解析单选题 ${i + 1} ===`)
    console.log(block.substring(0, 300))

    try {
      // 移除开头的题号（如 "1." "2、" 等）
      const blockWithoutNum = block.replace(/^\s*\d+\s*[.、．]\s*/, '')
      
      // 查找选项A的位置
      const optionAIndex = blockWithoutNum.search(/\n?\s*A\s*[.、．·]/i)
      if (optionAIndex === -1) {
        errors.push(`单选题 ${i + 1}: 未找到选项A`)
        continue
      }

      // 提取题目内容（从开头到选项A之前）
      const content = cleanText(blockWithoutNum.substring(0, optionAIndex))

      if (!content) {
        errors.push(`单选题 ${i + 1}: 题目内容为空`)
        continue
      }

      // 提取选项部分
      const optionsText = blockWithoutNum.substring(optionAIndex)
      
      // 提取选项 - 支持多种格式
      const optionAExtract = optionsText.match(/A\s*[.、．·]\s*([\s\S]*?)(?=\n?\s*B\s*[.、．·])/i)
      const optionBExtract = optionsText.match(/B\s*[.、．·]\s*([\s\S]*?)(?=\n?\s*C\s*[.、．·])/i)
      const optionCExtract = optionsText.match(/C\s*[.、．·]\s*([\s\S]*?)(?=\n?\s*D\s*[.、．·])/i)
      const optionDExtract = optionsText.match(/D\s*[.、．·]\s*([\s\S]*?)(?=\n?\s*答案|$)/i)

      if (!optionAExtract || !optionBExtract || !optionCExtract || !optionDExtract) {
        errors.push(`单选题 ${i + 1}: 选项不完整`)
        continue
      }

      const options = [
        `A. ${cleanText(optionAExtract[1])}`,
        `B. ${cleanText(optionBExtract[1])}`,
        `C. ${cleanText(optionCExtract[1])}`,
        `D. ${cleanText(optionDExtract[1])}`,
      ]

      console.log('选项:', options)

      // 提取答案
      const answerMatch = block.match(/答案\s*[：:]\s*([ABCD])/i)
      if (!answerMatch) {
        errors.push(`单选题 ${i + 1}: 未找到答案`)
        continue
      }
      const correctAnswer = answerMatch[1].toUpperCase()

      console.log('答案:', correctAnswer)

      // 从该题目对应的 HTML 块中提取图片
      const images = extractImagesFromHtml(htmlBlock)
      
      console.log(`单选题 ${i + 1} 图片数量:`, images.length)

      questions.push({
        type: 'SINGLE_CHOICE',
        content,
        contentHtml: content,
        images: images.length > 0 ? images : undefined,
        options,
        correctAnswer,
        score: 2,
      })

      console.log(`单选题 ${i + 1} 解析成功`)
    } catch (error) {
      console.error(`单选题 ${i + 1} 解析失败:`, error)
      errors.push(`单选题 ${i + 1}: 解析失败`)
    }
  }

  return { questions, errors }
}

/**
 * 解析判断题（支持图片）
 */
function parseTrueFalseQuestions(text: string, html: string): {
  questions: ParsedQuestion[]
  errors: string[]
} {
  const questions: ParsedQuestion[] = []
  const errors: string[] = []

  // 按答案分割题目块
  const textBlocks = splitByAnswer(text)
  const htmlBlocks = splitHtmlByAnswer(html)
  
  console.log(`判断题：共分割出 ${textBlocks.length} 个题目块`)

  for (let i = 0; i < textBlocks.length; i++) {
    const block = textBlocks[i]
    const htmlBlock = htmlBlocks[i] || ''
    
    console.log(`=== 解析判断题 ${i + 1} ===`)
    console.log(block.substring(0, 200))

    try {
      // 移除开头的题号
      const blockWithoutNum = block.replace(/^\s*\d+\s*[.、．]\s*/, '')
      
      // 提取题目内容（到答案之前）
      const contentMatch = blockWithoutNum.match(/^([\s\S]*?)(?=\n?\s*答案\s*[：:])/i)
      if (!contentMatch) {
        errors.push(`判断题 ${i + 1}: 无法解析题目内容`)
        continue
      }
      const content = cleanText(contentMatch[1])

      if (!content) {
        errors.push(`判断题 ${i + 1}: 题目内容为空`)
        continue
      }

      // 提取答案
      const answerMatch = block.match(/答案\s*[：:]\s*([√×对错正确错误TF✓✗])/i)
      if (!answerMatch) {
        errors.push(`判断题 ${i + 1}: 未找到答案`)
        continue
      }

      let correctAnswer: string
      const rawAnswer = answerMatch[1]
      if (['√', '对', '正确', 'T', '✓'].includes(rawAnswer)) {
        correctAnswer = '√'
      } else if (['×', '错', '错误', 'F', '✗'].includes(rawAnswer)) {
        correctAnswer = '×'
      } else {
        errors.push(`判断题 ${i + 1}: 无法识别答案 "${rawAnswer}"`)
        continue
      }

      // 从该题目对应的 HTML 块中提取图片
      const images = extractImagesFromHtml(htmlBlock)
      
      console.log(`判断题 ${i + 1} 图片数量:`, images.length)

      questions.push({
        type: 'TRUE_FALSE',
        content,
        contentHtml: content,
        images: images.length > 0 ? images : undefined,
        correctAnswer,
        score: 1,
      })

      console.log(`判断题 ${i + 1} 解析成功`)
    } catch (error) {
      console.error(`判断题 ${i + 1} 解析失败:`, error)
      errors.push(`判断题 ${i + 1}: 解析失败`)
    }
  }

  return { questions, errors }
}

/**
 * 验证解析后的题目数据
 */
export function validateQuestions(questions: ParsedQuestion[]): string[] {
  const errors: string[] = []

  questions.forEach((q, index) => {
    if (!q.content || q.content.trim().length === 0) {
      errors.push(`题目 ${index + 1}: 内容不能为空`)
    }

    if (q.type === 'SINGLE_CHOICE') {
      if (!q.options || q.options.length !== 4) {
        errors.push(`题目 ${index + 1}: 单选题必须有 4 个选项`)
      }
      if (!['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
        errors.push(`题目 ${index + 1}: 单选题答案必须是 A/B/C/D`)
      }
    }

    if (q.type === 'TRUE_FALSE') {
      if (!['√', '×'].includes(q.correctAnswer)) {
        errors.push(`题目 ${index + 1}: 判断题答案必须是 √ 或 ×`)
      }
    }
  })

  return errors
}
