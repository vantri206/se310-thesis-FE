import { Link } from 'react-router-dom'

export const Breadcrumb = ({ title }: { title: string }) => (
  <nav className="breadcrumb">
    <Link to="/">Trang chủ</Link>
    <span>/</span>
    {title}
  </nav>
)
