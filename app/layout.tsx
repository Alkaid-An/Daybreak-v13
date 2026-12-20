import './globals.css'
import './investigation.css'
import './studio.css'
import './night.css'
import './personnel.css'
import './hq.css'
import './radio.css'
import './second.css'
import './folio.css'
import './memorial.css'
import './review.css'
export const metadata = {
  title: '破晓 DAYBREAK · 禁毒教育模拟系统',
  description: '走进夜班办公室，阅读案卷，做出你的选择。',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
