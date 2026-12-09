import Footer from '@/components/Footer'
import Header from '@/components/Header'
import './tools.css'

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="no-print"><Header /></div>
      {children}
      <div className="no-print"><Footer /></div>
    </>
  )
}
